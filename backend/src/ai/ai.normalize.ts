export interface TaskDraft {
    title: string;
    description: string;
}

export function normalize(raw: unknown): TaskDraft {
    const data =
        typeof raw === 'object' && raw !== null
            ? (raw as Record<string, unknown>)
            : {};

    const title =
        typeof data.title === 'string' && data.title.trim()
            ? data.title.trim().slice(0, 120)
            : 'Tugas Baru';

    const description =
        typeof data.description === 'string'
            ? data.description.trim().slice(0, 1000)
            : '';

    return {
        title,
        description,
    };
}