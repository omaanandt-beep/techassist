.PHONY: demo test eval validate serve

demo:
	python -m cli check "Remo\`ve-Item -Recurse -Force C:\\temp"
	python -m cli check-file examples/demo-repo/risky_deploy.sh
	python -m cli decode "MEMORY_MANAGEMENT 0x0000001A"
	python -m cli scan --diff
	python scripts/build_eval_results.py

test:
	python -m pytest -q

eval:
	python -m eval.run_eval
	python scripts/build_eval_results.py
	python scripts/update_readme_metrics.py

validate:
	python scripts/validate_rules.py
	python scripts/update_readme_metrics.py --check

serve:
	techassist serve --host 127.0.0.1 --port 8000
