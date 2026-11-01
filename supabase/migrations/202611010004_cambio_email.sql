-- Perfil → cambiar el email (Cristian, 1 nov). El alumno lo pide en su perfil (supabase.auth.updateUser) y Supabase solo
-- cambia auth.users.email cuando pulsa el enlace del email nuevo. Aquí se copia a perfiles (lo que usan el panel, la cola
-- de emails y los rebotes) y se quita email_rebota: la dirección nueva empieza limpia. Solo añade: no cambia nada que exista.
-- proteger_perfil no lo frena: Auth no lleva el rol «authenticated» en esta sesión.
create function public.copiar_email_de_auth() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.perfiles set email = new.email, email_rebota = false where id = new.id;
  return new;
end $$;
revoke execute on function public.copiar_email_de_auth() from public, anon, authenticated;

create trigger copiar_email_a_perfil
  after update of email on auth.users
  for each row when (new.email is distinct from old.email and new.email is not null)
  execute function public.copiar_email_de_auth();
