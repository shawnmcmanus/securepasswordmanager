export async function encryptVaultItem(plaintext, encryptionKey) {
  try {
    // Generate a random IV (96 bits for GCM)
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintextBuffer = new TextEncoder().encode(plaintext);
    
    // Encrypt using AES-256-GCM
    const encryptedData = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
        tagLength: 128
      },
      encryptionKey,
      plaintextBuffer
    );
    
    const encryptedArray = new Uint8Array(encryptedData);
    const authTagLength = 16; // 128 bits = 16 bytes
    const encryptedDataOnly = encryptedArray.slice(0, encryptedArray.length - authTagLength);
    const authTag = encryptedArray.slice(encryptedArray.length - authTagLength);
    
    return {
      encrypted_data: encryptedDataOnly,
      iv: iv,
      auth_tag: authTag
    };
  } catch (error) {
    console.error("Encryption error:", error);
    throw new Error("Failed to encrypt vault item: " + error.message);
  }
}

export async function decryptVaultItem(encryptedData, iv, authTag, encryptionKey) {
  try {
    const encryptedArray = encryptedData instanceof Uint8Array 
      ? encryptedData 
      : new Uint8Array(encryptedData);
    const ivArray = iv instanceof Uint8Array ? iv : new Uint8Array(iv);
    const authTagArray = authTag instanceof Uint8Array ? authTag : new Uint8Array(authTag);
    
    const combinedData = new Uint8Array(encryptedArray.length + authTagArray.length);
    combinedData.set(encryptedArray, 0);
    combinedData.set(authTagArray, encryptedArray.length);
    
    // Decrypt using AES-256-GCM
    const decryptedData = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: ivArray,
        tagLength: 128
      },
      encryptionKey,
      combinedData
    );
    
    // Convert ArrayBuffer to string
    const plaintext = new TextDecoder().decode(decryptedData);
    return plaintext;
  } catch (error) {
    console.error("Decryption error:", error);
    throw new Error("Failed to decrypt vault item: " + error.message);
  }
}

export function base64ToUint8Array(base64) {
  const binaryString = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function uint8ArrayToBase64(data) {
  const array = data instanceof Uint8Array ? data : new Uint8Array(data);
  const binaryString = String.fromCharCode.apply(null, array);
  return btoa(binaryString);
}

export async function importEncryptionKey(keyMaterial) {
  try {
    // Convert string to Uint8Array if needed
    let keyArray;
    if (typeof keyMaterial === 'string') {
      // Assume it's base64 encoded
      keyArray = base64ToUint8Array(keyMaterial);
    } else if (keyMaterial instanceof ArrayBuffer) {
      keyArray = new Uint8Array(keyMaterial);
    } else {
      keyArray = keyMaterial;
    }
    
    // Import the key for AES-256-GCM
    const key = await crypto.subtle.importKey(
      "raw",
      keyArray,
      {
        name: "AES-GCM",
        length: 256
      },
      false, // not extractable
      ["encrypt", "decrypt"]
    );
    
    return key;
  } catch (error) {
    console.error("Key import error:", error);
    throw new Error("Failed to import encryption key: " + error.message);
  }
}
