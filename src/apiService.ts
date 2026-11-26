// apiService.ts
import type { MenuItem } from './types';
import { DOMAIN_WEB, object_mn, __sessionToken1, __sessionToken2 } from './global';
import { __callp } from './callapi';

// API Endpoints & Base Configuration
const API_BASE_URL = DOMAIN_WEB();
const QUERY_OBJECT_ENDPOINT = `${API_BASE_URL}/api/query-object`;
const QUERY_OBJECT_IN_TABLE_ENDPOINT = `${API_BASE_URL}/api/query-object-in-table`;
const SAVE_OBJECT_ENDPOINT = `${API_BASE_URL}/api/save-object`;
const GET_OBJECT_SCHEMA_ENDPOINT = `${API_BASE_URL}/api/get-object-schema`;
const COL_LIST_ENDPOINT = DOMAIN_WEB() + `${API_BASE_URL}/api/colList`;
const TRACK_VIEW_ENDPOINT = `${API_BASE_URL}/api/intent`;
const COMMERCE_SEARCH_ENDPOINT = `${API_BASE_URL}/api/prq`;

export interface APIPayload {
  id: string;
  sessionid: string;
}

export interface WhereClauseItem {
  col_name: string;
  value: string | number;
  type: string;
  operator: string;
}

export interface QueryObjectPayload {
  tableName?: string;
  objectid?: string;
  whereClause: WhereClauseItem[];
}

export interface ShowFormPayload {
  objectid: string;
  sessionId?: string;
  src?: string;
}

export interface GetListPayload {
  col_id: string;
  [key: string]: any;
}

export interface GetObjectRecordsPayload {
  tableName?: string;
  objectid?: string;
  whereClause: any[];
  filterColumns: any[];
  sessionid?: string;
}

export interface SaveColumnItem {
  col_name: string;
  value: string | number;
}

export interface DoSavePayload {
  tableName: string;
  columns: SaveColumnItem[];
  sessionid: string;
}

export interface TrackViewPayload {
  objectid: string;
  target: string;
  operator: string;
  recordid: string;
  value: string;
  sessionid: string;
}

export interface SearchCommercePayload {
  searchtext: string;
}

/**
 * Loads menu items from backend API via POST and captures formid field
 * @param level - Numeric level filter (e.g. 2)
 * @param pid - Parent ID string UUID filter
 */
export const menuLoader = async (
  level: number,
  pid: string
): Promise<MenuItem[]> => {
  const payload: QueryObjectPayload = {
    objectid: object_mn,
    whereClause: [
      { col_name: 'level', value: level, type: 'INT', operator: '=' },
      { col_name: 'pid', value: pid, type: 'VARCHAR', operator: '=' },
    ],
  };
  try {
    return await __callp<MenuItem[]>(payload, QUERY_OBJECT_ENDPOINT);
  } catch (error) {
    console.error('Error calling menuLoader API:', error);
    throw error;
  }
};

/**
 * Fetches table records by posting a JSON query configuration payload
 * @param queryParams - JSON object containing query details
 */
export const getTableRecords = async <T = any>(queryParams: object): Promise<T> => {
  try {
    return await __callp(queryParams, QUERY_OBJECT_IN_TABLE_ENDPOINT);
  } catch (error) {
    console.error('Error calling getTableRecords API:', error);
    throw error;
  }
};

/**
 * Fetches form layout and column definitions for a given object schema
 * @param payload - Object containing objectid and optional sessionId
 */
export const showForm = async <T = any>(payload: ShowFormPayload): Promise<T> => {
  try {
    return await __callp(payload, GET_OBJECT_SCHEMA_ENDPOINT);
    //const sessionToken = response.headers.get(__sessionToken1) || response.headers.get(__sessionToken2);
    //(response as any).sessionToken = sessionToken;
    //return data;
  } catch (error) {
    console.error('Error calling showForm API:', error);
    throw error;
  }
};

/**
 * Fetches column list options dynamically using col_id
 * @param payload - Object containing col_id parameter
 */
export const getList = async <T = any>(payload: GetListPayload): Promise<T> => {
  try {
    return await __callp(payload, COL_LIST_ENDPOINT);
  } catch (error) {
    console.error('Error calling getList API:', error);
    throw error;
  }
};

/**
 * Fetches object records by calling query-object endpoint
 * @param payload - Object containing tableName and whereClause
 */
export const getObjectRecords = async <T = any>(payload: GetObjectRecordsPayload): Promise<T> => {
  try {
    return await __callp(payload, QUERY_OBJECT_ENDPOINT);
  } catch (error) {
    console.error('Error calling getObjectRecords API:', error);
    throw error;
  }
};

/**
 * Saves object configuration data by calling save-object endpoint
 * @param payload - Object containing tableName and columns array
 */
export const doSave = async <T = any>(payload: DoSavePayload): Promise<T> => {
  try {
    return await __callp(payload, SAVE_OBJECT_ENDPOINT);
  } catch (error) {
    console.error('Error calling doSave API:', error);
    throw error;
  }
};

/**
 * Tracks view intent by posting data to the /api/intent endpoint
 * @param payload - Object containing objectid, target, operator, recordid, and value
 */
export const trackView = async <T = any>(payload: TrackViewPayload): Promise<T> => {
  try {
    return await __callp(payload, TRACK_VIEW_ENDPOINT);  
  } catch (error) {
    console.error('Error calling trackView API:', error);
    throw error;
  }
};

/**
 * Searches commerce records via /api/prq with lowercase text normalization
 * @param payload - Object containing searchtext string
 */
export const searchCommerce = async <T = any>(payload: SearchCommercePayload): Promise<T> => {
  try {
    const formattedPayload = {
      searchtext: payload.searchtext ? payload.searchtext.toLowerCase() : '',
    };
    return await __callp(formattedPayload, COMMERCE_SEARCH_ENDPOINT); 
  } catch (error) {
    console.error('Error calling searchCommerce API:', error);
    throw error;
  }
};