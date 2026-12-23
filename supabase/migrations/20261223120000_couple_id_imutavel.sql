-- Revisão de segurança: o casal define o que cada um enxerga, então o próprio usuário não o troca.
-- Entrada no casal (convite), quando existir, deve ser uma função SECURITY DEFINER que confira o convite.
CREATE OR REPLACE FUNCTION public.bloqueia_troca_de_casal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.couple_id IS DISTINCT FROM OLD.couple_id AND current_user IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'forbidden: couple_id' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_couple_id_imutavel
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.bloqueia_troca_de_casal();
