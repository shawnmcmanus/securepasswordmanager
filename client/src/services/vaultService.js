import { getApiUrl } from "../utils/api";
import { 
  encryptVaultItem, 
  decryptVaultItem, 
  importEncryptionKey,
  base64ToUint8Array,
  uint8ArrayToBase64
} from "../utils/crypto";

function createHttpError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function mapToEncryptedFormat(entry) {
  return {
    title: entry.serviceName || "",
    username: entry.username || "",
    password: entry.password || "",
    url: entry.website || ""
  };
}

function mapToFrontendFormat(encryptedData, vaultItemId) {
  return {
    id: vaultItemId,
    serviceName: encryptedData.title || "",
    username: encryptedData.username || "",
    password: encryptedData.password || "",
    website: encryptedData.url || ""
  };
}

export async function getVaultItems(encryptionKey, accessToken) {
  const API_BASE_URL = getApiUrl();
  
  try {
    const key = encryptionKey instanceof CryptoKey 
      ? encryptionKey 
      : await importEncryptionKey(encryptionKey);
    
    const response = await fetch(`${API_BASE_URL}/api/vault/`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      credentials: "include"
    });
    
    if (!response.ok) {
      throw createHttpError(`Failed to fetch vault items: ${response.statusText}`, response.status);
    }
    
    const vaultItems = await response.json();
    
    const decryptedEntries = await Promise.all(
      vaultItems.map(async (item) => {
        try {
          const itemResponse = await fetch(`${API_BASE_URL}/api/vault/${item.vault_item_id}`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${accessToken}`
            },
            credentials: "include"
          });
          
          if (!itemResponse.ok) {
            console.error(`Failed to fetch item ${item.vault_item_id}`);
            return null;
          }
          
          const fullItem = await itemResponse.json();
          
          const encryptedData = base64ToUint8Array(fullItem.encrypted_data);
          const iv = base64ToUint8Array(fullItem.iv);
          const authTag = base64ToUint8Array(fullItem.auth_tag);
          
          const decryptedJson = await decryptVaultItem(encryptedData, iv, authTag, key);
          const decryptedData = JSON.parse(decryptedJson);

          return mapToFrontendFormat(decryptedData, item.vault_item_id);
        } catch (error) {
          console.error(`Error decrypting item ${item.vault_item_id}:`, error);
          return null;
        }
      })
    );
    
    return decryptedEntries.filter(entry => entry !== null);
  } catch (error) {
    console.error("Error fetching vault items:", error);
    throw error;
  }
}

export async function createVaultItem(entry, encryptionKey, accessToken) {
  const API_BASE_URL = getApiUrl();
  
  try {
    const key = encryptionKey instanceof CryptoKey 
      ? encryptionKey 
      : await importEncryptionKey(encryptionKey);
    
    const encryptedFormat = mapToEncryptedFormat(entry);
    const plaintextJson = JSON.stringify(encryptedFormat);
    
    const { encrypted_data, iv, auth_tag } = await encryptVaultItem(plaintextJson, key);
    
    const encryptedDataBase64 = uint8ArrayToBase64(encrypted_data);
    const ivBase64 = uint8ArrayToBase64(iv);
    const authTagBase64 = uint8ArrayToBase64(auth_tag);
    
    const response = await fetch(`${API_BASE_URL}/api/vault/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      credentials: "include",
      body: JSON.stringify({
        encrypted_data: encryptedDataBase64,
        iv: ivBase64,
        auth_tag: authTagBase64
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw createHttpError(errorData.detail || `Failed to create vault item: ${response.statusText}`, response.status);
    }
    
    const createdItem = await response.json();
    
    return mapToFrontendFormat(encryptedFormat, createdItem.vault_item_id);
  } catch (error) {
    console.error("Error creating vault item:", error);
    throw error;
  }
}

export async function updateVaultItem(id, entry, encryptionKey, accessToken) {
  const API_BASE_URL = getApiUrl();
  
  try {
    const key = encryptionKey instanceof CryptoKey 
      ? encryptionKey 
      : await importEncryptionKey(encryptionKey);
    
    const encryptedFormat = mapToEncryptedFormat(entry);
    const plaintextJson = JSON.stringify(encryptedFormat);
    
    const { encrypted_data, iv, auth_tag } = await encryptVaultItem(plaintextJson, key);
    
    const encryptedDataBase64 = uint8ArrayToBase64(encrypted_data);
    const ivBase64 = uint8ArrayToBase64(iv);
    const authTagBase64 = uint8ArrayToBase64(auth_tag);
    
    const response = await fetch(`${API_BASE_URL}/api/vault/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      credentials: "include",
      body: JSON.stringify({
        encrypted_data: encryptedDataBase64,
        iv: ivBase64,
        auth_tag: authTagBase64
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw createHttpError(errorData.detail || `Failed to update vault item: ${response.statusText}`, response.status);
    }
    
    const updatedItem = await response.json();
    
    return mapToFrontendFormat(encryptedFormat, updatedItem.vault_item_id);
  } catch (error) {
    console.error("Error updating vault item:", error);
    throw error;
  }
}

export async function deleteVaultItem(id, accessToken) {
  const API_BASE_URL = getApiUrl();
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/vault/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      credentials: "include"
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw createHttpError(errorData.detail || `Failed to delete vault item: ${response.statusText}`, response.status);
    }
  } catch (error) {
    console.error("Error deleting vault item:", error);
    throw error;
  }
}
