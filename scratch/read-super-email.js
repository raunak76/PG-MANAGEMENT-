const { loadEnvConfig } = require('@next/env');
loadEnvConfig(process.cwd());
console.log('Super Admin Email:', process.env.SUPER_ADMIN_EMAIL);
console.log('JWT Secret length:', process.env.JWT_SECRET ? process.env.JWT_SECRET.length : 0);
