.PHONY: install dev dev-backend dev-frontend test lint i18n-check format build-web build-mac clean

PYTHON ?= python3
VENV ?= .venv
PIP := $(VENV)/bin/pip
PY := $(VENV)/bin/python

install:
	$(PYTHON) -m venv $(VENV)
	$(PIP) install --upgrade pip
	$(PIP) install -r requirements-dev.txt
	cd frontend && npm install

dev:
	./scripts/dev_all.sh

dev-backend:
	./scripts/dev_backend.sh

dev-frontend:
	./scripts/dev_frontend.sh

test:
	./scripts/test.sh
	cd frontend && npm test

lint:
	./scripts/lint.sh

i18n-check:
	$(PY) scripts/check_i18n.py

format:
	./scripts/format.sh

build-web:
	./scripts/build_web.sh

build-mac:
	./scripts/build_mac.sh

clean:
	./scripts/clean.sh
