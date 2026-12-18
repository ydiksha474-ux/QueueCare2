import { getDailyAnalytics } from '../services/analyticsService.js';
import { toDateKey } from '../utils/dateKey.js';

export async function dailyAnalytics(req, res, next) {
  try {
    const dateKey = req.query.dateKey || toDateKey();
    const analytics = await getDailyAnalytics(dateKey);
    res.json({ success: true, analytics });
  } catch (err) {
    next(err);
  }
}
