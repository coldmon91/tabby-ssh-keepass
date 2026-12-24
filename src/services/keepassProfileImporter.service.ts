import { Injectable, NgZone } from '@angular/core'
import { ConfigService, ProfilesService } from 'tabby-core'
import { SSHProfileImporter } from 'tabby-ssh'
import { KeePassService } from './keepass.service'
import { SshTarget } from './kdbxSshTargets'
import { flatGroupName, nestKeePassGroups, profileIdFor } from './profileGroupTree'

// One save raises several file events; reload once after they settle.
const RELOAD_DELAY_MS = 300

// Shows the KeePass SSH entries as read-only profiles in folders that mirror the database groups.
@Injectable({ providedIn: 'root' })
export class KeePassProfileImporter extends SSHProfileImporter {
    private targets: SshTarget[] = []
    private loadedPath: string | null = null
    private reloadSequence = 0
    private reloadTimer: ReturnType<typeof setTimeout> | null = null

    constructor (
        private config: ConfigService,
        private keePass: KeePassService,
        private zone: NgZone,
        profiles: ProfilesService,
    ) {
        super()
        this.nestGroupsIn(profiles)
        this.keePass.onDatabaseChanged(() => this.scheduleReload())
    }

    // Never waits for the database: a slow decrypt or a keychain prompt would block Tabby's whole profile list.
    async getProfiles (): Promise<any[]> {
        const kdbxPath: string | null = this.config.store.keepass?.kdbxPath || null
        if (kdbxPath !== this.loadedPath) {
            this.loadedPath = kdbxPath
            this.targets = []
            void this.reload()
        }

        return this.targets.map(t => ({
            id: profileIdFor(t),
            type: 'ssh',
            name: t.name,
            icon: 'fas fa-key',
            group: flatGroupName(t),
            options: { host: t.host, port: t.port, user: t.user },
        }))
    }

    // Importers can only name a single-level group, so the result of getProfileGroups() is rearranged.
    // On any failure Tabby's own flat groups are kept.
    private nestGroupsIn (profiles: any): void {
        const getProfileGroups = profiles.getProfileGroups
        if (typeof getProfileGroups !== 'function') return
        profiles.getProfileGroups = async (...args: any[]) => {
            const groups = await getProfileGroups.apply(profiles, args)
            this.repaintAfterCaller()
            try {
                return nestKeePassGroups(groups, this.targets)
            } catch (e) {
                console.warn('[KeePass] Cannot nest profile folders:', e)
                return groups
            }
        }
    }

    // Callers that use native async/await continue outside Angular's zone, so a tree reloaded in the
    // background would stay invisible until the next click. The macrotask runs after they stored the result.
    private repaintAfterCaller (): void {
        setTimeout(() => this.zone.run(() => undefined))
    }

    private scheduleReload (): void {
        if (this.reloadTimer) clearTimeout(this.reloadTimer)
        this.reloadTimer = setTimeout(() => {
            this.reloadTimer = null
            void this.reload()
        }, RELOAD_DELAY_MS)
    }

    private async reload (): Promise<void> {
        const sequence = ++this.reloadSequence
        const targets = await this.keePass.listSshTargets()
        if (sequence !== this.reloadSequence) return
        // Every refresh reaches all config listeners, so skip saves that did not touch the list.
        if (JSON.stringify(targets) === JSON.stringify(this.targets)) return
        this.targets = targets
        this.refreshProfileViews()
    }

    // Tabby has no public "profiles changed" signal. emitChange() refreshes the views without writing the config file.
    private refreshProfileViews (): void {
        this.zone.run(() => (this.config as any).emitChange?.())
    }
}
