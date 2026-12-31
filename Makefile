.PHONY: dev test test-py test-web build sample-data run-engine db-up db-down

dev:
	cd apps/web && npm run dev

test: test-py test-web

test-py:
	python -m unittest discover -s services/data-engine/tests -v

test-web:
	cd apps/web && npm test && npm run typecheck && npm run lint

build:
	cd apps/web && npm run build

sample-data:
	python scripts/generate_sample_data.py

run-engine:
	PYTHONPATH=services/data-engine python -m stockpilot_engine.cli 		--orders templates/sample-data/sample_orders.csv 		--returns templates/sample-data/sample_returns.csv 		--settlements templates/sample-data/sample_settlements.csv 		--ad-spend templates/sample-data/sample_ad_spend.csv 		--sku-costs templates/sample-data/sample_sku_costs.csv 		--out /tmp/stockpilot_out

db-up:
	docker compose up -d postgres

db-down:
	docker compose down
