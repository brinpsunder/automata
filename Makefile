DIST_DIR = dist

.PHONY: install run dev build preview check clean

install:
	npm install

run: dev

dev:
	npm run dev

build:
	npm run build

preview:
	npm run preview

check:
	npm run check

serve:
	cd $(DIST_DIR) && npx http-server .

clean:
	rm -rf node_modules package-lock.json $(DIST_DIR)
