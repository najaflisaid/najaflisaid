// Cloudflare R2 ilə fayl yükləmə
const R2_WORKER_URL = "https://bold-rice-9bb6.saidnajafki.workers.dev";

export const uploadFile = async (file, folder = "uploads") => {
  try {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    const ext = file.name.split('.').pop();
    const fileName = `${folder}/${timestamp}_${randomStr}.${ext}`;
    
    const response = await fetch(`${R2_WORKER_URL}/${fileName}`, {
      method: "PUT",
      body: file,
      headers: {
        "Content-Type": file.type || "application/octet-stream"
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "Fayl yüklənə bilmədi");
    }
    
    return { success: true, url: `${R2_WORKER_URL}/${fileName}` };
  } catch (error) {
    console.error("Upload error:", error);
    return { success: false, error: error.message };
  }
};

export const uploadMultipleFiles = async (files, folder = "uploads") => {
  const results = [];
  for (const file of files) {
    const result = await uploadFile(file, folder);
    results.push(result);
  }
  return results;
};
