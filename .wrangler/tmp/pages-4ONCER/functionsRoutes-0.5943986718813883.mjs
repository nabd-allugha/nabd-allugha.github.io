import { onRequestOptions as __api_admin_js_onRequestOptions } from "/tmp/ghpush/functions/api/admin.js"
import { onRequestPost as __api_admin_js_onRequestPost } from "/tmp/ghpush/functions/api/admin.js"
import { onRequestGet as __api_content_js_onRequestGet } from "/tmp/ghpush/functions/api/content.js"
import { onRequestOptions as __api_content_js_onRequestOptions } from "/tmp/ghpush/functions/api/content.js"
import { onRequestGet as __api_reviews_js_onRequestGet } from "/tmp/ghpush/functions/api/reviews.js"
import { onRequestOptions as __api_reviews_js_onRequestOptions } from "/tmp/ghpush/functions/api/reviews.js"
import { onRequestPost as __api_reviews_js_onRequestPost } from "/tmp/ghpush/functions/api/reviews.js"

export const routes = [
    {
      routePath: "/api/admin",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_admin_js_onRequestOptions],
    },
  {
      routePath: "/api/admin",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_admin_js_onRequestPost],
    },
  {
      routePath: "/api/content",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_content_js_onRequestGet],
    },
  {
      routePath: "/api/content",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_content_js_onRequestOptions],
    },
  {
      routePath: "/api/reviews",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_reviews_js_onRequestGet],
    },
  {
      routePath: "/api/reviews",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_reviews_js_onRequestOptions],
    },
  {
      routePath: "/api/reviews",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_reviews_js_onRequestPost],
    },
  ]