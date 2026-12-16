import { defineConfig } from 'vite';

export default defineConfig({
	server: {
		proxy: {
			'/moxfield-scanner': {
				changeOrigin: true,
				rewrite: path => path.replace(/^\/moxfield-scanner/, '/scanner'),
				target: 'https://assets.moxfield.net',
			},
		},
	},
});
