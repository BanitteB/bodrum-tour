-- "Put pictures in the right order" challenge type.
ALTER TABLE public.tour_stops DROP CONSTRAINT IF EXISTS tour_stops_challenge_type_check;
ALTER TABLE public.tour_stops ADD CONSTRAINT tour_stops_challenge_type_check CHECK (challenge_type = ANY (ARRAY[
  'photo','riddle','code','multiple_choice','image_hunt',
  'tap_image','hot_cold','compass','puzzle','cipher_wheel','counter','scramble','action','sequence']));
NOTIFY pgrst, 'reload schema';
