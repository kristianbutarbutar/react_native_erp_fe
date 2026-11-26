/**
 * ChecklistPanel.ts
 * Enterprise-grade control panel service for managing checklist data synchronization and form persistence.
 */

import { dropItem } from './Derado';
import { createForm } from './NewPanel';
import { showForm } from './../../apiService';

const __D_COMMAND:string = '/api/drop-obj-ret';

export interface ColumnAttribute {
  col_name: string;
  value: string | number;
  [key: string]: any;
}

export interface SaveControlInput {
  objectid: string;
  columns: ColumnAttribute[];
  sessionid: string;
  recordid: string;
}

export interface SaveControlResponse {
  success: boolean;
  message?: Record<string, any> | string;
  data?: any;
  [key: string]: any;
}

export function getColumnValue(cols:any, targetName: string): any {
  // If this function is called repeatedly on the same array without index caching,
  // build an inline dictionary or use Array.prototype.find for small arrays (< 10 items).
  const col = cols.find( c => c.col_name === targetName);
  return col ? col.value : "";
}

/**
 * Handles dropping existing checklist items and persisting new or updated form states.
 * 
 * @param input - The payload containing objectid, columns, sessionid, and recordid.
 * @returns The response from the form creation service (__call2).
 */
export async function saveControl(input: SaveControlInput): Promise<SaveControlResponse> {
  try {
    
    const __call_cols = await showForm({objectid:input.objectid, sessionId:input.sessionid, src:`https://amgreat.id`});

    let sessionToken = "";
    
    if (__call_cols && __call_cols.sessionToken){
        sessionToken = __call_cols.sessionToken ? __call_cols.sessionToken : "";
    } else {
        return {success:false};
    }

    // 1. Drop existing item reference via Derado.ts
   const __call1 = await dropItem({
      objectid: input.objectid,
      recordid: input.recordid,
      sessionid: sessionToken,
    }, __D_COMMAND );

    // 2. Create/update form state via NewPanel.ts
    const __cols = input.columns; __cols.push({col_name:"menuid", value:input.recordid});
    
    let ____cols : any[]= [];
    
    if (__call_cols && Array.isArray(__call_cols.columns)){

        __call_cols.columns.map((col:any) => {
            ____cols.push({col_name:col.col_name, value: getColumnValue(__cols, col.col_name) });
        });

    }

    const __sv_payload = {
      objectid: input.objectid,
      columns: ____cols,
      sessionId: sessionToken,
      sessionToken: sessionToken
    };

    const __call2 = await createForm(__sv_payload);

    // 3. Return __call2 response
    return __call2;
  } catch (error: any) {
    console.error('[ChecklistPanel] Error in saveControl execution:', error);
  }
}