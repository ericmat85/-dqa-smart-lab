// These credentials are intentionally public only when explicitly configured.
export function parsePublicDemoLogin(value) {
 if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
 const {email,password}=value;
 if (typeof email !== 'string' || email.length>254 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length<12 || password.length>128) return null;
 return {email:email.trim().toLowerCase(),password};
}
