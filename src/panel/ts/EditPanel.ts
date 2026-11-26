// panel/ts/EditPanel.ts
import { DOMAIN_WEB, DOMAIN_QONLY_WEB } from '../../global';
import { __callp } from './../../callapi';

export const GET_OBJECT_SCHEMA_ENDPOINT = `${DOMAIN_QONLY_WEB()}/api/get-object-schema`;
export const UPDATE_OBJECT_ENDPOINT = `${DOMAIN_WEB()}/api/update-object`;
export const COL_LIST_ENDPOINT = `${DOMAIN_QONLY_WEB()}/api/colList`;

export interface ShowFormPayload {
  src?: string;
  tableName: string;
  objectId?: string;
}

export interface ShowFormResult {
  success: boolean;
  data?: any;
  error?: string;
  sessionToken?: string;
}

export interface UpdateColumnItem {
  col_name: string;
  value: any;
}

export interface UpdateObjectPayload {
  sessionToken: string;
  tableName: string;
  recordid: string;
  sessionid?: string;
  columns: UpdateColumnItem[];
}

export interface UpdateObjectResult {
  success: boolean;
  data?: any;
  error?: string;
}

export interface GetListPayload {
  col_id: string;
}

export interface GetListResult {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Fetches the object schema details for the EditPanel component.
 */
export async function showForm(
  payload: ShowFormPayload,
  endpoint: string = GET_OBJECT_SCHEMA_ENDPOINT
): Promise<ShowFormResult> {
  const tableName = payload?.tableName?.trim();

  if (!tableName) {
    return {
      success: false,
      error: "Missing required parameter 'ObjectId'.",
    };
  }
  try {
    const apiPayload: ShowFormPayload = { tableName, src: `https://amgreat.id` };
    const data = await __callp(apiPayload, endpoint);
    return { success:true, data:data, sessionToken: data.sessionToken || "" };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Failed to fetch object schema',
    };
  }
}

/**
 * Submits updated record fields back to the backend.
 * Calls http://localhost:3000/api/update-object (configurable).
 * Payload: { tableName: objectid, recordid: recordid, sessionid: '', columns: [{ col_name: '', value: '' }] }
 */
export async function updateObject(
  payload: UpdateObjectPayload,
  endpoint: string = UPDATE_OBJECT_ENDPOINT
): Promise<UpdateObjectResult> {
  const objectid = payload?.tableName?.trim();
  const recordId = payload?.recordid?.trim();

  if (!objectid || !recordId) {
    return {
      success: false,
      error: "Missing required parameters 'object id' or 'recordid'.",
    };
  }

  try {
    const apiPayload = {
      tableName:objectid,
      recordid: recordId,
      sessionid: payload.sessionToken || '',
      columns: payload.columns || [],
    };
    const data = await __callp(apiPayload, endpoint);
    return {
      success: true,
      data,
    };
  } catch (err: any) {
    console.error('Error in updateObject:', err);
    return {
      success: false,
      error: err?.message || 'Failed to update object',
    };
  }
}

/**
 * Fetches list options for a given column ID (col_id).
 */
export async function getList(
  payload: GetListPayload,
  endpoint: string = COL_LIST_ENDPOINT
): Promise<GetListResult> {
  const colId = payload?.col_id?.trim();

  if (!colId) {
    return {
      success: false,
      error: "Missing required parameter 'col_id'.",
    };
  }

  try {
    const data = await __callp({ col_id: colId }, endpoint);
    return { success:true, data:data, };
  } catch (err: any) {
    console.error('Error in getList:', err);
    return {
      success: false,
      error: err?.message || 'Failed to fetch column list options',
    };
  }
}
export default showForm;