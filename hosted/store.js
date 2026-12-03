import { renderDashboard } from '../packages/merchant/dashboard.js';
import { shopResponse } from './shop-response.js';

export default { fetch: (request, env) => shopResponse(request, env, renderDashboard) };
