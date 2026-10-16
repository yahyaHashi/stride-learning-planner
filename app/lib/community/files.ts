"use client";

import { createClient } from "@/lib/supabase/client";
import type { CommunityResource } from "./model";

export const resourceFileTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"];
export const resourceFileLimit = 20 * 1024 * 1024;
export function checkResourceFile(file: Pick<File, "size" | "type" | "name">) {
  if (!file.size) return "Choose a file that is not empty.";
  if (file.size > resourceFileLimit) return "Choose a file smaller than 20 MB.";
  const extensions: Record<string,string[]> = {"application/pdf":["pdf"],"image/jpeg":["jpg","jpeg"],"image/png":["png"],"image/webp":["webp"],"text/plain":["txt"]};
  if (!extensions[file.type]?.includes(file.name.split(".").pop()?.toLowerCase() ?? "")) return "Choose a PDF, PNG, JPG, WebP, or text file.";
  return null;
}

async function previewFiles<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("stride-resource-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Browser file storage is unavailable."));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("files", mode), request = operation(transaction.objectStore("files"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(new Error("The file could not be saved in this browser."));
    });
  } finally { db.close(); }
}

export async function saveResourceFile(file: File, circle: string, owner: string, id: string, preview: boolean) {
  const error = checkResourceFile(file); if (error) throw new Error(error);
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())), b => b.toString(16).padStart(2,"0")).join("");
  const name = file.name.slice(0,255), filename = name.replace(/[^a-zA-Z0-9._-]/g,"_");
  const path = `${circle}/${owner}/${id}/${digest}-${filename}`;
  if (preview) await previewFiles("readwrite", store => store.put(file, path));
  else {
    const storage = createClient().storage.from("circle-resources");
    const uploaded = await storage.upload(path, file, {contentType:file.type, upsert:false});
    if (uploaded.error) {
      // An identical retry can reuse the immutable, content-addressed upload.
      const existing = await storage.info(path);
      if (existing.error || existing.data.size !== file.size || existing.data.contentType !== file.type) throw new Error("Your file could not be uploaded. Please try again.");
    }
  }
  return {path,name,type:file.type,size:file.size};
}

export async function openResourceFile(resource: CommunityResource, preview: boolean) {
  // Open during the click so asynchronous retrieval does not lose the user gesture.
  const viewer = window.open("about:blank", "_blank");
  if (viewer) viewer.opener = null;
  try {
    let url: string;
    if (preview) {
      const blob = await previewFiles<Blob | undefined>("readonly", store => store.get(resource.content));
      if (!blob) throw new Error("This file is unavailable in this browser. Ask its author to share it again.");
      url = URL.createObjectURL(blob);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } else {
      const response = await fetch(`/api/community/resources/${resource.id}/file`), value = await response.json();
      if (!response.ok) throw new Error(value.error ?? "This file could not be opened.");
      url = value.url;
    }
    if (viewer) viewer.location.replace(url);
    else { const anchor = document.createElement("a"); anchor.href = url; anchor.download = resource.file_name ?? resource.title; anchor.click(); }
  } catch(error) { viewer?.close(); throw error; }
}
