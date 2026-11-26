// panel/ts/Configuration.ts
import { __callp } from './../../callapi';

export const QUERY_OBJECT_ENDPOINT = `/api/query-object`;
export const QUERY_TABS_ENDPOINT = `/api/inquery`;

export interface WhereClauseItem {
    col_name: string;
    value: any;
    type?: string;
    operator?: string;
}

export interface LoadTabsPayload {
    tableName?: string;
    objectid: string;
    whereClause?: WhereClauseItem[];
    sessionId?: string;
    [key: string]: any;
}

export interface LoadTabsResult {
    success: boolean;
    data?: any;
    error?: string;
}

export interface GetTabsPayload {
    objectid: string;
    parenttabid: string;
    recordid: string;
}

export interface GetTabsResult {
    success: boolean;
    data?: any;
    error?: string;
}

const DEFAULT_LOAD_TABS_PAYLOAD: LoadTabsPayload = {
    objectid: '',
    whereClause: [
        { col_name: 'level', value: 1, type: 'INT', operator: '=' },
        { col_name: 'pid', value: 'ROOT', type: 'STRING', operator: '=' },
    ],
};

/**
 * Calls the API to load configuration tabs matching the provided payload query.
 *
 * @param payload - JSON input containing tableName and whereClause filters.
 * @param endpoint - Configurable API endpoint URL (defaults to http://localhost:3000/api/query-object).
 * @returns Promise resolving to the API response object.
 */
export async function loadTabs(
    payload: LoadTabsPayload = DEFAULT_LOAD_TABS_PAYLOAD,
    endpoint: string = QUERY_OBJECT_ENDPOINT
): Promise<LoadTabsResult> {
    try {
        const apiPayload: LoadTabsPayload = {
            objectid: payload?.objectid,
            whereClause: payload?.whereClause,
            ...(payload?.sessionId ? { sessionId: payload.sessionId } : {}),
        };
        const data = await __callp( apiPayload, endpoint );
        return {
            success: true,
            data,
        };
    } catch (err: any) {
        console.error('Error in loadTabs (Configuration):', err);
        return {
            success: false,
            error: err?.message || 'Failed to load configuration tabs',
        };
    }
}

/**
 * Calls the API to fetch tabs dynamically based on parent tab ID and record ID.
 *
 * @param input - Object containing objectid, parenttabid, and recordid.
 * @param endpoint - Configurable API endpoint URL (defaults to http://localhost:3001/api/query).
 * @returns Promise resolving to the API response object.
 */
export async function getTabs(
    input: GetTabsPayload,
    endpoint: string = QUERY_TABS_ENDPOINT
): Promise<GetTabsResult> {
    try {
        const requestPayload = {
            objectid: input.objectid,
            whereClause: [ { col_name: 'pid', value: input.parenttabid},
            ],
            filterColumns: ['id', 'pid', 'label', 'level', 'target_tsx', 'formid', 'icon'],
            recordid: input.recordid,
        };
        const data = await __callp( requestPayload, endpoint );
        return {
            success: true,
            data,
        };
    } catch (err: any) {
        console.error('Error in getTabs (Configuration):', err);
        return {
            success: false,
            error: err?.message || 'Failed to fetch tabs',
        };
    }
}

export default loadTabs;