// worker.js - Proxy requests from Cloudflare to your self-hosted API backend
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    
    // Replace with your actual hosted Express companion server URL, e.g., Render/Koyeb service URL
    const BACKEND_HOST = env.BACKEND_API_URL || "https://your-whatsapp-agent-api.onrender.com";
    
    if (url.pathname.startsWith("/api/")) {
      // Forward all administrative API requests directly to the Node companion server
      const targetUrl = `${BACKEND_HOST}${url.pathname}${url.search}`;
      
      const newRequest = new Request(targetUrl, {
        method: request.method,
        headers: {
          ...Object.fromEntries(request.headers.entries()),
          // Preserve headers or carry authentication
        },
        body: request.method !== "GET" && request.method !== "HEAD" ? request.body : undefined,
      });
      
      return await fetch(newRequest);
    }
    
    // Otherwise fallback to static Pages asset routing
    return await env.ASSETS.fetch(request);
  }
};
