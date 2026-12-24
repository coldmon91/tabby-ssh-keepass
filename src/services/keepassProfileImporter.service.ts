import { Injectable, NgZone } from '@angular/core'
import { ConfigService } from 'tabby-core'
import { SSHProfileImporter } from 'tabby-ssh'
import { KeePassService } from './keepass.service'
import { DEFAULT_SSH_PORT, SshTarget } from './kdbxSshTargets'
import { findMatchingGroupId } from './profileGroupMatcher'

const FALLBACK_GROUP = 'KeePass'
// One save raises several file events; reload once after they settle.
const RELOAD_DELAY_MS = 300

function addressKey (host: string, port?: number): string {
    return `${host.toLowerCase()}:${port ?? DEFAULT_SSH_PORT}`
}

// Shows KeePass SSH entries that have no Tabby profile yet as read-only profiles.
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
    ) {
        super()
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

        const tabbyGroups = this.config.store.groups ?? []
        const existing = new Set<string>(
            (this.config.store.profiles ?? [])
                .filter((p: any) => p.type === 'ssh' && p.options?.host)
                .map((p: any) => addressKey(p.options.host, p.options.port)),
        )
        return this.targets
            .filter(t => !existing.has(addressKey(t.host, t.port)))
            .map(t => ({
                id: `keepass:${t.id}`,
                type: 'ssh',
                name: t.name,
                icon: 'fas fa-key',
                group: findMatchingGroupId(t.groupPath, tabbyGroups)
                    ?? [FALLBACK_GROUP, ...t.groupPath].join(' / '),
                options: { host: t.host, port: t.port, user: t.user },
            }))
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
