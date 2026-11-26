import {DOMAIN_CHAT_WEB} from '../../global';
import { __callp } from './../../callapi';

const API_BASE_CHAT_URL = DOMAIN_CHAT_WEB(); 

export interface ChatCallParams {
  action: string;
  uid: string;
  touid?: string[];
  message?: string;
  timestamp?: string;
}

export interface ChatResponse {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Calls the chat API endpoint to read or write messages.
 * 
 * @param params ChatCallParams containing action, uid, touid, optional message, and timestamp.
 * @param endpoint Optional custom endpoint URL, defaults to 'http://localhost:3333/api/chat'.
 * @returns Promise<ChatResponse>
 */
export async function callChat(
  params: ChatCallParams,
  endpoint: string = `${API_BASE_CHAT_URL}/api/chat`
): Promise<ChatResponse> {
  try {
    const data = await __callp(params, endpoint);    
    return {
      success: true,
      data: data,
    };
  } catch (error: any) {
    console.error('Failed to call chat API:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
    };
  }
}