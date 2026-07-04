import { Agent } from "node:https"
import axios, { type Method } from "axios"
import { NextResponse } from "next/server"

const insecureHttpsAgent = new Agent({ rejectUnauthorized: false })

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{ path: string[] }>
}

function buildTargetUrl(path: string[], search: string) {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured")
  }

  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`
  return new URL(`api/${path.join("/")}${search}`, normalizedBaseUrl)
}

function canHaveBody(method: string) {
  return !["GET", "HEAD"].includes(method.toUpperCase())
}

async function proxyRequest(request: Request, context: RouteContext) {
  const { path } = await context.params
  const targetUrl = buildTargetUrl(path, new URL(request.url).search)
  const headers = new Headers(request.headers)

  headers.delete("host")
  headers.delete("connection")
  headers.delete("content-length")

  const requestBody = canHaveBody(request.method)
    ? Buffer.from(await request.arrayBuffer())
    : undefined

  try {
    const response = await axios({
      url: targetUrl.toString(),
      method: request.method as Method,
      headers: Object.fromEntries(headers.entries()),
      data: requestBody,
      responseType: "arraybuffer",
      validateStatus: () => true,
      httpsAgent:
        process.env.NODE_ENV === "development" ? insecureHttpsAgent : undefined,
    })

    const responseHeaders = new Headers()
    const contentType = response.headers["content-type"]
    const setCookie = response.headers["set-cookie"]

    if (typeof contentType === "string") {
      responseHeaders.set("content-type", contentType)
    }

    if (typeof setCookie === "string") {
      responseHeaders.append("set-cookie", setCookie)
    }

    if (Array.isArray(setCookie)) {
      for (const cookie of setCookie) {
        responseHeaders.append("set-cookie", cookie)
      }
    }

    return new NextResponse(Buffer.from(response.data), {
      status: response.status,
      headers: responseHeaders,
    })
  } catch (error) {
    console.error("Failed to proxy", targetUrl.toString(), error)
    return NextResponse.json(
      { message: "Failed to reach upstream API" },
      { status: 502 }
    )
  }
}

export async function GET(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function POST(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function PUT(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function PATCH(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}