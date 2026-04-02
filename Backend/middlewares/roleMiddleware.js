// middleware/roleMiddleware.js
export const requireRole = (roles = []) => (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    if (!Array.isArray(roles)) roles = [roles];
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient rights' });
    }
    next();
  } catch (err) {
    return res.status(500).json({ message: 'Server error in role check' });
  }
};
