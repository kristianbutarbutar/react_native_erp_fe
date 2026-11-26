import { getCookies } from './ecom/ts/public'; 
import { __sessionToken1,__sessionToken2, __publicClient} from './global';
/**
 * Fetches object schema details from the backend by posting an objectid payload.
 * @param payload - Object containing objectid e.g. { objectid: 'obj_123' }
 * @param endpoint - Optional URI override to make the target URL dynamically configurable
 */
export const __callp = async <T = any>(
    payload: any,
    endpoint: string
): Promise<T> => {
    try {
        const cookies = getCookies({ attribute: [__publicClient] });
        const publicClientValue = cookies[__publicClient] || '';

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 
            'X-Session-Token': (payload ? payload.sessionid || "" : "" ), 'X-Public-Client': publicClientValue || "", },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP status ${response.status}: ${errorText}`);
        }
        const sessionToken = response.headers.get(__sessionToken1) || response.headers.get(__sessionToken2);
        const parsed = (await response.json()) as T;
        return {
        ...parsed,
        sessionToken: sessionToken || "",
      };
    } catch (error) {
        console.error('Error calling getObjectSchema API:', error);
        throw error;
    }
};