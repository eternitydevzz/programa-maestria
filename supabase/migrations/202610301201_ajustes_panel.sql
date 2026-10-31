-- Panel → Ajustes (plan §8.8): el popup de subir de plan (§7.17) pasa a ajustes.popup_subir_plan con los textos que
-- estaban escritos en PopupSubirPlan.tsx y la agenda que se repetía en correo/avisos.ts. Lo lee el servidor (el layout
-- y los avisos) con la clave de servicio; lo edita el admin (RLS «admin escribe ajustes»). Solo añade datos.
insert into public.ajustes (clave, valor) values
  ('popup_subir_plan', $json${
    "etiqueta": "Programa completo",
    "titulo": "No veas 1.000 horas:",
    "titulo_negrita": "dale 1.000 horas a la IA",
    "texto": "Todo lo que necesitas para vender Sistemas IA en USA, con directos, revisión y los 9 Sistemas.",
    "extras": [
      {"titulo": "Todos los episodios", "detalle": "Sin candados en ningún módulo"},
      {"titulo": "Los 9 Sistemas", "detalle": "Repos privados de GitHub con su guía"},
      {"titulo": "Directos L · X · V", "detalle": "7 PM, hora de Nueva York"},
      {"titulo": "Entregables revisados", "detalle": "Feedback del equipo"}
    ],
    "titulo_candado": "está en el programa completo",
    "texto_candado": "Tu progreso se mantiene. Al pasar, se cancela tu Club y se te descuenta lo que pagaste del último mes.",
    "nota": "Pago seguro con Stripe",
    "agenda": "https://api.leadconnectorhq.com/widget/booking/X7qpsbS2ChORZkwO4O3f?utm_source=agenda-biblioteca-programa"
  }$json$::jsonb)
on conflict (clave) do nothing;
