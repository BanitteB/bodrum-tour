-- Kid-friendly challenge types, per-stop settings, stickers and a tour mascot.
ALTER TABLE public.tour_stops ADD COLUMN IF NOT EXISTS challenge_config jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.tour_stops ADD COLUMN IF NOT EXISTS sticker text;
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS mascot_name text;

ALTER TABLE public.tour_stops DROP CONSTRAINT IF EXISTS tour_stops_challenge_type_check;
ALTER TABLE public.tour_stops ADD CONSTRAINT tour_stops_challenge_type_check CHECK (challenge_type = ANY (ARRAY[
  'photo','riddle','code','multiple_choice','image_hunt',
  'tap_image','hot_cold','compass','puzzle','cipher_wheel','counter','scramble','action']));

NOTIFY pgrst, 'reload schema';
