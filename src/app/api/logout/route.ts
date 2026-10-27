// Salir: borra la cookie de sesión y vuelve al login.
import { NextResponse } from "next/server";
import { COOKIE_SESION } from "@/lib/sesion";

export function POST(req: Request): Response {
  const res = NextResponse.redirect(new URL("/login", req.url), 303);
  res.cookies.delete(COOKIE_SESION);
  return res;
}
