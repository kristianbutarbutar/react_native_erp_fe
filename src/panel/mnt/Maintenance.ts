import {DOMAIN_WEB} from '../../global';
import { __callp } from './../../callapi';

export interface DropMenuPayload {
  objectid: string;
  selectedmenuid: string;
  sessionid: string;
}

export interface DropMenuResponse {
  success: boolean;
  message?: string;
  error?: string;
  [key: string]: any;
}

const API_BASE_URL = DOMAIN_WEB();

export async function dropMenu(input: DropMenuPayload): Promise<DropMenuResponse> {
  try {
    const payload = {
      tableName: input.objectid,
      recordid: input.selectedmenuid,
      sessionid: input.sessionid,
      columns:[{col_name:'id', value:input.selectedmenuid}],
      children:[{tableName:input.objectid, columns:[{col_name:'pid', value:input.selectedmenuid}]}],
    };
    return await __callp(payload, `${API_BASE_URL}/api/drop`);
  } catch (error: any) {
    console.error('Error in dropMenu API call:', error);
    return {
      success: false,
      error: error?.message || 'Network error while attempting to drop object.',
    };
  }
}