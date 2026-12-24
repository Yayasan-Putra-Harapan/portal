export type ChatLink = { title: string; url: string };

export type ChatOutcome = {
    refused: boolean;
    links: ChatLink[];
    token: string | null;
};

type StreamLine =
    | { type: 'delta'; text: string }
    | ({ type: 'done' } & ChatOutcome)
    | { type: 'error'; message: string };

/**
 * Read a newline-delimited JSON answer. Resolves with the outcome, and rejects
 * when the server reports an error or the stream ends before it is complete.
 */
export async function readChatStream(
    response: Response,
    onDelta: (text: string) => void,
): Promise<ChatOutcome> {
    if (!response.ok || !response.body) {
        throw new Error(`Chat request failed (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    for (;;) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
            if (!line.trim()) {
                continue;
            }

            const event = JSON.parse(line) as StreamLine;

            if (event.type === 'delta') {
                onDelta(event.text);
            } else if (event.type === 'done') {
                return event;
            } else {
                throw new Error(event.message);
            }
        }

        if (done) {
            throw new Error('Chat stream ended early');
        }
    }
}
