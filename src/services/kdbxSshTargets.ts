export interface SshTarget {
    id: string
    name: string
    host: string
    port: number
    user: string
    // Group names from the top level down, without the database root group.
    groupPath: string[]
}

export const DEFAULT_SSH_PORT = 22

const SSH_URL_PATTERN = /^ssh:\/\/(\[[^\]]+\]|[^\s/:@]+)(?::(\d+))?\/?$/i

export function fieldText (entry: any, name: string): string {
    const field = entry.fields.get(name)
    if (!field) return ''
    return typeof field.getText === 'function' ? field.getText() : String(field)
}

export function parseSshUrl (url: string): { host: string, port: number } | null {
    const match = SSH_URL_PATTERN.exec(url.trim())
    if (!match) return null
    return { host: match[1], port: match[2] ? Number(match[2]) : DEFAULT_SSH_PORT }
}

export function collectSshTargets (db: any): SshTarget[] {
    const targets: SshTarget[] = []
    const recycleBinId: string | undefined = db.meta?.recycleBinUuid?.id

    const visit = (group: any, groupPath: string[]): void => {
        if (recycleBinId && group.uuid?.id === recycleBinId) return
        for (const entry of group.entries ?? []) {
            const address = parseSshUrl(fieldText(entry, 'URL'))
            if (!address) continue
            targets.push({
                ...address,
                id: entry.uuid.id,
                name: fieldText(entry, 'Title') || address.host,
                user: fieldText(entry, 'UserName'),
                groupPath,
            })
        }
        for (const child of group.groups ?? []) {
            visit(child, [...groupPath, child.name ?? ''])
        }
    }

    for (const root of db.groups) visit(root, [])
    return targets
}
