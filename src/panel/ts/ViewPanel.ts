// panel/ts/ViewPanel.ts
import {DOMAIN_WEB, DOMAIN_QONLY_WEB} from '../../global';
import { __callp } from './../../callapi';

export const GET_OBJECT_SCHEMA_ENDPOINT = `${DOMAIN_QONLY_WEB()}/api/get-object-schema`;
export const VIEW_OBJECT_ITEM_ENDPOINT = `${DOMAIN_WEB()}/api/query-object`;

export interface ViewPanelPayload {
  tableName: string;
}

export interface ViewPanelResult {
  success: boolean;
  data?: any;
  error?: string;
}

export interface WhereClauseItem {
  col_name: string;
  value: any;
  operator?: string;
}

export interface ViewObjectItemPayload {
  tableName?: string;
  objectid?: string;
  sessionId?: string;
  whereClause: WhereClauseItem[];
}

export interface ViewObjectItemResult {
  success: boolean;
  data?: any;
  objectLabel?: string;
  view?: any;
  error?: string;
}

/**
 * Fetches the object schema details for the ViewPanel component.
 */
export async function showForm(
  payload: ViewPanelPayload,
  endpoint: string = GET_OBJECT_SCHEMA_ENDPOINT
): Promise<ViewPanelResult> {
  const objectid = payload?.tableName?.trim();

  if (!objectid) {
    return {
      success: false,
      error: "Missing required parameter 'objectid'.",
    };
  }
  try {
    const data = await __callp({ objectid }, endpoint);
    return {
      success: true,
      data,
    };
  } catch (err: any) {
    console.error('Error in showForm (ViewPanel):', err);
    return {
      success: false,
      error: err?.message || 'Failed to fetch object schema',
    };
  }
}

/**
 * Fetches specific record details using a table name and where clause filters.
 */
export async function viewObjectItem(
  payload: ViewObjectItemPayload,
  endpoint: string = VIEW_OBJECT_ITEM_ENDPOINT
): Promise<ViewObjectItemResult> {
  const objectid = payload?.tableName?.trim() || payload?.objectid?.trim();

  if (!objectid) {
    return {
      success: false,
      error: "Missing required parameter objectid.",
    };
  }

  try {
    const apiPayload = {
      tableName:objectid,
      sessionid: payload.sessionId || '',
      whereClause: payload.whereClause || [],
    };
    const data = await __callp(apiPayload, endpoint);
    return { success: true, data:data, };
  } catch (err: any) {
    console.error('Error in viewObjectItem (ViewPanel):', err);
    return {
      success: false,
      error: err?.message || 'Failed to fetch item record details',
    };
  }
}

export default showForm;