// Real, crisp line icons (lucide) in place of hand-drawn SVGs. All take a
// className for sizing/colour (currentColor), e.g. "w-5 h-5 text-gold".
import {
  Scissors, Check, Star, Clock, Calendar, MapPin, Mail, Phone, Bell,
  ArrowRight, Plus, X, Users, User, Armchair, Sparkles, Crown, Flame,
  CalendarClock, Hourglass, Wind,
} from 'lucide-react';

export {
  Scissors, Check, Star, Clock, Calendar, MapPin, Mail, Phone, Bell,
  ArrowRight, Plus, X, Users, User, Sparkles, Crown, Flame, CalendarClock,
  Hourglass, Wind,
};

// Kept names from the old module so existing imports keep working.
export const Chair = Armchair;

type P = { className?: string };

/** A slim, animated barber-pole stripe - a real CSS element, not a drawing. */
export const BarberPole = ({ className }: P) => (
  <span
    aria-hidden
    className={`inline-block rounded-full barber-pole animate-pole ring-1 ring-ink/10 ${className ?? ''}`}
  />
);

/** Category -> a clean icon for cut cards and menu groups. */
export const CategoryArt = ({ category, className }: { category: string; className?: string }) => {
  switch (category) {
    case 'Beard': return <Flame className={className} />;
    case 'Combo': return <Crown className={className} />;
    case 'Styling': return <Sparkles className={className} />;
    case 'Add-on': return <Star className={className} />;
    default: return <Scissors className={className} />;
  }
};
