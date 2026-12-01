# A value from .env, read when a target needs it.
env = $(or $(shell grep -E '^$(1)=' .env 2>/dev/null | cut -d= -f2-),$(error $(1) is not set in .env))

build:
	@echo ⌛ building...
	yarn run build
	@echo done

install:
	@echo ⌛ installing...
	yarn
	@echo done

lint:
	@echo ⌛ linting...
	yarn run lint
	@echo done

# Whatever already holds a port is stopped first. The page's api composes this service, so the page starts once the service answers.
run:
	@scripts/free-port.sh $(call env,PORT)
	@scripts/free-port.sh $(call env,NOTIFICATIONS_SERVER_PORT)
	@echo ⌛ running development...
	yarn run serve & yarn run build:watch & curl -s --retry 60 --retry-connrefused --retry-delay 1 -o /dev/null http://localhost:$(call env,NOTIFICATIONS_SERVER_PORT)/health; yarn run development

run.production:
	@scripts/free-port.sh $(call env,PORT)
	@echo ⌛ running production...
	yarn run build && yarn run build:server && NODE_ENV=production node Server/dist/index.js

run.server:
	@echo ⌛ running the server...
	yarn run serve

start:
	@echo ⌛ starting...
	@test -f .env || { cp .env.template .env; echo "Fill in every value in .env, then run make start again."; exit 1; }
	yarn install
	@$(MAKE) run

typecheck:
	@echo ⌛ type checking...
	yarn run typecheck
	@echo done

# This repo's English, sent to KICL_I18N_URL in .env the way each deploy's Words step sends it. A release later, words.prune also removes the keys the files no longer have.
words:
	@node --env-file-if-exists=.env scripts/words.mjs Client/src/locales

words.prune:
	@node --env-file-if-exists=.env scripts/words.mjs Client/src/locales prune
