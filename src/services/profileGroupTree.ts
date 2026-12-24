import { SshTarget } from './kdbxSshTargets'

export const KEEPASS_ROOT_NAME = 'KeePass'
const KEEPASS_ROOT_ID = 'keepass-group:root'
const PROFILE_ID_PREFIX = 'keepass:'

export function profileIdFor (target: SshTarget): string {
    return PROFILE_ID_PREFIX + target.id
}

// Single-level name shown when Tabby cannot display the nested folders.
export function flatGroupName (target: SshTarget): string {
    return [KEEPASS_ROOT_NAME, ...target.groupPath.map(g => g.name)].join(' / ')
}

// Moves the KeePass profiles out of Tabby's flat groups into folders that mirror the database groups.
export function nestKeePassGroups (groups: any[], targets: SshTarget[]): any[] {
    const targetsByProfileId = new Map(targets.map(t => [profileIdFor(t), t]))
    const isKeePass = (profile: any): boolean => targetsByProfileId.has(profile.id)

    const keepassProfiles: any[] = []
    const otherGroups: any[] = []
    for (const group of groups) {
        const moved = (group.profiles ?? []).filter(isKeePass)
        if (!moved.length) {
            otherGroups.push(group)
            continue
        }
        keepassProfiles.push(...moved)
        const remaining = group.profiles.filter((p: any) => !isKeePass(p))
        if (remaining.length) otherGroups.push({ ...group, profiles: remaining })
    }
    if (!keepassProfiles.length) return groups

    const folders = new Map<string, any>()
    const ensureFolder = (id: string, name: string, parentGroupId?: string): any => {
        let folder = folders.get(id)
        if (!folder) {
            folder = { id, name, editable: false, profiles: [], ...parentGroupId ? { parentGroupId } : {} }
            folders.set(id, folder)
        }
        return folder
    }

    for (const profile of keepassProfiles) {
        let folder = ensureFolder(KEEPASS_ROOT_ID, KEEPASS_ROOT_NAME)
        for (const group of targetsByProfileId.get(profile.id)!.groupPath) {
            folder = ensureFolder(`keepass-group:${group.id}`, group.name, folder.id)
        }
        folder.profiles.push(profile)
    }
    return [...otherGroups, ...folders.values()]
}
