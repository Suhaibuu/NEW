import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1]; // "Bearer <token>"
    if (!token)
        return res.status(401).json({ message: "No token. Access denied." });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
        req.user = decoded; // { id, role }
        next();
    } catch (err) {
        res.status(401).json({ message: "Invalid or expired token." });
    }
};

// Allow only specific roles
export const allowRoles = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user?.role))
        return res.status(403).json({ message: "Access denied: insufficient role." });
    next();
};

export default authMiddleware;
