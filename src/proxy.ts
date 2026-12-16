import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth/server";

/**
 * Protegge tutte le pagine: senza una sessione valida si va su /accesso.
 * Gira su Node (predefinito in Next 16), quindi verifica la sessione sul database.
 */
export async function proxy(request: NextRequest) {
  const sessione = await auth.api.getSession({ headers: request.headers });
  if (sessione) return NextResponse.next();

  const accesso = new URL("/accesso", request.url);
  return NextResponse.redirect(accesso);
}

export const config = {
  // Esclusi: pagina di accesso, app offline (statica, senza dati), API del login, file statici e della PWA.
  matcher: [
    "/((?!accesso|offline|api/auth|_next/static|_next/image|icons/|icon.png|apple-icon.png|manifest.webmanifest|sw.js|favicon.ico).*)",
  ],
};
