export const logger =
    (prefix: string) =>
    (...content: unknown[]): void =>
        console.log('[simple-tilling-shell]', `[${prefix}]`, ...content);
