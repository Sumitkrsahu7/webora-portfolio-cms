import { environment } from '../environments/environment';

export const ADMIN_BRAND = {
  name: environment.brandName || 'VELANTURE',
  shortName: environment.brandShortName || environment.brandName || 'VELANTURE',
  tagline: 'A Collaborative Digital Solutions Team',
};
