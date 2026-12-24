export interface TabbyGroup {
    id: string
    name: string
    parentGroupId?: string
}

// "Servers" in KeePass and "Servers Group" in Tabby name the same group.
function normalizeGroupName (name: string): string {
    return name.trim().toLowerCase().replace(/\s+group$/, '')
}

function tabbyGroupPath (group: TabbyGroup, groupsById: Map<string, TabbyGroup>): string[] {
    const path: string[] = []
    const visited = new Set<string>()
    let current: TabbyGroup | undefined = group
    while (current && !visited.has(current.id)) {
        visited.add(current.id)
        path.unshift(normalizeGroupName(current.name ?? ''))
        current = current.parentGroupId ? groupsById.get(current.parentGroupId) : undefined
    }
    return path
}

function commonSuffixLength (a: string[], b: string[]): number {
    let length = 0
    while (length < a.length && length < b.length && a[a.length - 1 - length] === b[b.length - 1 - length]) length++
    return length
}

// Finds the Tabby group with the same name; among namesakes the closest parent path wins.
export function findMatchingGroupId (keepassPath: string[], tabbyGroups: TabbyGroup[]): string | null {
    const wanted = keepassPath.map(normalizeGroupName)
    const groupsById = new Map(tabbyGroups.map(g => [g.id, g]))

    let bestId: string | null = null
    let bestLength = 0
    for (const group of tabbyGroups) {
        const length = commonSuffixLength(wanted, tabbyGroupPath(group, groupsById))
        if (length > bestLength) {
            bestId = group.id
            bestLength = length
        }
    }
    return bestId
}
