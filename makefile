# The dev server's port, from .env; whatever already holds it is stopped first.
DEV_PORT := $(or $(shell grep -E '^PORT=' .env 2>/dev/null | cut -d= -f2),3400)
SERVER_PORT := $(or $(shell grep -E '^NOTIFICATIONS_SERVER_PORT=' .env 2>/dev/null | cut -d= -f2),3401)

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

run:
	@scripts/free-port.sh $(DEV_PORT)
	@scripts/free-port.sh $(SERVER_PORT)
	@echo ⌛ running development...
	yarn run types; yarn run serve & yarn run build:watch & yarn run development

run.production:
	@scripts/free-port.sh $(DEV_PORT)
	@echo ⌛ running production...
	yarn run build && NODE_ENV=production yarn run serve

run.server:
	@echo ⌛ running the server...
	yarn run serve

start:
	@echo ⌛ starting...
	@test -f .env || cp .env.template .env
	yarn install
	@$(MAKE) run

typecheck:
	@echo ⌛ type checking...
	yarn run typecheck
	@echo done

types:
	@echo ⌛ fetching remote types...
	yarn run types
	@echo done

# This service's record for a local gateway, in the registry folder outside every repo that the gateway reads.
REGISTRY ?= $(HOME)/.kicl/registry

registry.local:
	@mkdir -p $(REGISTRY)/services
	@yarn run registry record http://localhost:3401/api > $(REGISTRY)/services/notifications.json
	@echo "wrote $(REGISTRY)/services/notifications.json"

# This repo's English, sent to I18N_URL in .env the way each deploy's Words step sends it. A release later, words.prune also removes the keys the files no longer have.
words:
	@node --env-file-if-exists=.env scripts/words.mjs Client/src/locales

words.prune:
	@node --env-file-if-exists=.env scripts/words.mjs Client/src/locales prune
