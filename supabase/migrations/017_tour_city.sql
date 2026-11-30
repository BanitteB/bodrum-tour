-- Which city a tour belongs to (home screen city picker). Existing tours are Bodrum.
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'bodrum';
NOTIFY pgrst, 'reload schema';
