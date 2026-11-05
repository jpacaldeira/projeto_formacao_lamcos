#!/usr/bin/env python3
"""Create a Git and Graphify review for one project stage."""

from __future__ import annotations

import argparse
import difflib
import html
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath


REPO_ROOT = Path(__file__).resolve().parents[2]
OUTPUT_ROOT = Path("docs/orelha/reviews")
EXCLUDED_DIRS = {
    ".git",
    ".ssh",
    ".obsidian",
    ".orelha",
    "node_modules",
    "build",
    "dist",
    "storage",
    "tmp",
}
PRIVATE_KEY_EXTENSIONS = {
    ".pem", ".key", ".p12", ".pfx", ".p7b", ".p7c", ".p7m", ".p7s",
    ".p8", ".der", ".jks", ".keystore", ".ppk", ".asc",
}
PRIVATE_KEY_BASENAMES = {"id_rsa", "id_dsa", "id_ecdsa", "id_ed25519"}
EXCLUDED_PREFIXES = (
    "tools/orelha/skills/grilling/",
    "docs/orelha/reviews/",
    "docs/superpowers/",
)


class ReviewError(RuntimeError):
    pass


def git(*args: str, check: bool = True, text: bool = True) -> str | bytes:
    result = subprocess.run(
        ["git", *args],
        cwd=REPO_ROOT,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=text,
        encoding="utf-8" if text else None,
        errors="replace" if text else None,
        check=False,
    )
    if check and result.returncode:
        stderr = result.stderr if isinstance(result.stderr, str) else result.stderr.decode("utf-8", "replace")
        raise ReviewError(f"git {' '.join(args)} falhou: {stderr.strip()}")
    return result.stdout


def resolve_commit(ref: str) -> str:
    result = git("rev-parse", "--verify", f"{ref}^{{commit}}")
    assert isinstance(result, str)
    return result.strip()


def relative_repo_path(value: str) -> str:
    normalized = value.replace("\\", "/")
    while normalized.startswith("./"):
        normalized = normalized[2:]
    return normalized.lstrip("/")


def should_exclude(path: str) -> bool:
    normalized = relative_repo_path(path)
    lowered = normalized.lower()
    parts = [part.lower() for part in PurePosixPath(normalized).parts]
    if not normalized or any(part in EXCLUDED_DIRS for part in parts):
        return True
    if any(part.startswith(".env") for part in parts):
        return True
    basename = PurePosixPath(normalized).name.lower()
    if PurePosixPath(normalized).suffix.lower() in PRIVATE_KEY_EXTENSIONS or basename in PRIVATE_KEY_BASENAMES:
        return True
    if lowered.startswith("tools/orelha/vendor/") and lowered != "tools/orelha/vendor/sources.md":
        return True
    if any(lowered.startswith(prefix) for prefix in EXCLUDED_PREFIXES):
        return True
    if any(("secret" in part or "credential" in part) for part in parts) and PurePosixPath(normalized).suffix.lower() not in {
        ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".sh", ".ps1", ".go", ".rs", ".java", ".rb", ".php", ".cs"
    }:
        return True
    return False


def safe_destination(root: Path, relative: str) -> Path:
    destination = root.joinpath(*PurePosixPath(relative).parts)
    resolved_parent = destination.parent.resolve()
    if root.resolve() not in (resolved_parent, *resolved_parent.parents):
        raise ReviewError(f"caminho inseguro no snapshot: {relative}")
    return destination


def copy_commit_snapshot(commit: str, destination: Path) -> None:
    archive = git("archive", "--format=tar", commit, text=False)
    assert isinstance(archive, bytes)
    destination.mkdir(parents=True, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as tar:
        for member in tar:
            name = relative_repo_path(member.name)
            if should_exclude(name):
                continue
            target = safe_destination(destination, name)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            elif member.isfile():
                source = tar.extractfile(member)
                if source is None:
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                with source, target.open("wb") as output:
                    shutil.copyfileobj(source, output)


def copy_worktree_snapshot(destination: Path) -> None:
    names = git("ls-files", "--cached", "--others", "--exclude-standard", "-z")
    assert isinstance(names, str)
    destination.mkdir(parents=True, exist_ok=True)
    for name in names.split("\0"):
        if not name or should_exclude(name):
            continue
        source = REPO_ROOT / Path(name)
        if not source.is_file() or source.is_symlink():
            continue
        target = safe_destination(destination, relative_repo_path(name))
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)


def matches_scope(path: str, scopes: list[str]) -> bool:
    if not scopes:
        return True
    normalized = relative_repo_path(path).casefold().rstrip("/")
    for scope in scopes:
        normalized_scope = relative_repo_path(scope).casefold().rstrip("/")
        if normalized == normalized_scope or normalized.startswith(normalized_scope + "/"):
            return True
    return False


def changed_paths(base: str, target: str | None, scopes: list[str]) -> list[dict[str, str]]:
    args = ["diff", "--name-status", "--no-renames", "-z", base]
    if target:
        args.append(target)
    names = git(*args)
    assert isinstance(names, str)
    fields = names.split("\0")
    changes: list[dict[str, str]] = []
    index = 0
    while index + 1 < len(fields):
        status, path = fields[index], fields[index + 1]
        index += 2
        if not path or should_exclude(path) or not matches_scope(path, scopes):
            continue
        changes.append({"status": status, "path": relative_repo_path(path)})
    if target is None:
        untracked = git("ls-files", "--others", "--exclude-standard", "-z")
        assert isinstance(untracked, str)
        known = {item["path"] for item in changes}
        for path in untracked.split("\0"):
            if path and path not in known and not should_exclude(path) and matches_scope(path, scopes):
                changes.append({"status": "A", "path": relative_repo_path(path)})
    return sorted(changes, key=lambda item: (item["path"].casefold(), item["status"]))


def read_untracked_text(path: str) -> str | None:
    full_path = REPO_ROOT / Path(path)
    if not full_path.is_file() or full_path.is_symlink():
        return None
    raw = full_path.read_bytes()
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return None


def write_git_diff(base: str, target: str | None, changes: list[dict[str, str]], output: Path) -> None:
    untracked_paths: set[str] = set()
    if target is None:
        untracked = git("ls-files", "--others", "--exclude-standard", "-z")
        assert isinstance(untracked, str)
        untracked_paths = set(untracked.split("\0"))
    # O Git fornece os arquivos históricos mesmo quando não existem no checkout atual.
    tracked = [
        item["path"] for item in changes
        if item["status"] != "A" or item["path"] not in untracked_paths
    ]
    chunks: list[str] = []
    if tracked:
        args = ["diff", "--no-ext-diff", "--no-color", "--no-renames", "--binary", base]
        if target:
            args.append(target)
        args.extend(["--", *tracked])
        result = git(*args, check=False)
        assert isinstance(result, str)
        chunks.append(result)

    if target is None:
        for item in changes:
            # git diff já inclui arquivos novos que entraram no índice ou em um commit.
            if item["status"] != "A" or item["path"] not in untracked_paths:
                continue
            content = read_untracked_text(item["path"])
            if content is None:
                chunks.append(f"\nBinary file added: {item['path']}\n")
                continue
            lines = content.splitlines(keepends=True)
            if content and not content.endswith(("\n", "\r")):
                lines[-1] += "\n"
            chunks.extend(difflib.unified_diff([], lines, fromfile="/dev/null", tofile=f"b/{item['path']}", n=3))
    output.write_text("".join(chunks), encoding="utf-8")


def run_graphify(args: list[str], *, env: dict[str, str], display: str) -> None:
    command = [sys.executable, "-m", "graphify", *args]
    print(f"[Graphify] {display}", flush=True)
    result = subprocess.run(command, cwd=REPO_ROOT, env=env, check=False)
    if result.returncode:
        raise ReviewError(f"comando Graphify falhou ({result.returncode}): {' '.join(args)}")


def sorted_graph_delta(delta: dict) -> dict:
    keys = ("new_nodes", "removed_nodes", "new_edges", "removed_edges")
    for key in keys:
        delta[key] = sorted(delta.get(key, []), key=lambda item: json.dumps(item, sort_keys=True, ensure_ascii=False))
    return delta


def callflow_sections(graph_path: Path, changed_paths: set[str]) -> dict:
    """Group Graphify's detected communities into readable project areas."""
    from graphify.paths import load_node_link_graph

    graph = load_node_link_graph(graph_path)
    community_sources: dict[str, set[str]] = {}
    for _, data in graph.nodes(data=True):
        community = data.get("community")
        source = relative_repo_path(str(data.get("source_file", "")))
        if community is None or not source or source.startswith("#"):
            continue
        community_sources.setdefault(str(community), set()).add(source)

    sections_by_name: dict[str, list[str]] = {}
    for community, sources in sorted(community_sources.items(), key=lambda item: item[0]):
        touched = sources.intersection(changed_paths)
        focus = touched or sources
        paths = [path.lower() for path in focus]
        joined = " ".join(paths)
        if any("authors" in path or "author_" in path or "/author." in path for path in paths):
            if any(any(token in path for token in ("/controllers/", "/services/", "/validators/")) for path in paths):
                name = "Autores: controller, serviço, regras e auditoria"
            else:
                name = "Autores: dados, resposta e testes"
        elif any("catalog_middleware" in path for path in paths):
            name = "Permissões do catálogo"
        elif any(any(token in path for token in ("auth", "access_token", "user")) for path in paths) and any(
            "middleware" in path or "controllers" in path for path in paths
        ):
            name = "Autenticação e acesso"
        elif any("/tests/" in path or path.endswith((".spec.ts", ".test.ts")) for path in paths):
            name = "Testes e contratos"
        elif any("/database/" in path or "migrations" in path or "schema.ts" in path for path in paths):
            name = "Banco de dados e persistência"
        elif any("/middleware/" in path or "/exceptions/" in path for path in paths):
            name = "Middlewares e erros HTTP"
        elif any("/services/" in path for path in paths):
            name = "Serviços da aplicação"
        elif any("/controllers/" in path for path in paths):
            name = "Controladores da API"
        elif any("docker-compose" in path for path in paths):
            name = "Ambiente local e PostgreSQL"
        elif any("/config/" in path or "/start/" in path for path in paths):
            name = "Inicialização e configuração"
        elif any("tools/orelha/" in path for path in paths):
            name = "Ferramentas Orelha"
        elif "package.json" in joined or "tsconfig" in joined:
            name = "Dependências e TypeScript"
        else:
            name = "Infraestrutura do backend"
        sections_by_name.setdefault(name, []).append(community)

    sections = [
        {"id": f"area-{index}", "name": name, "communities": communities}
        for index, (name, communities) in enumerate(sorted(sections_by_name.items()), start=1)
    ]
    return {"sections": sections}


def detected_limitations(graph_path: Path, snapshot_root: Path) -> list[str]:
    from graphify.paths import load_node_link_graph

    graph = load_node_link_graph(graph_path)
    route_path = "apps/backend/start/routes.ts"
    route_nodes = [
        data
        for _, data in graph.nodes(data=True)
        if relative_repo_path(str(data.get("source_file", ""))) == route_path
    ]
    route_symbols = [
        data
        for data in route_nodes
        if data.get("label") != PurePosixPath(route_path).name
        and data.get("id") != "apps_backend_start_routes"
    ]
    if (snapshot_root / Path(route_path)).is_file() and not route_symbols:
        return [f"Graphify não extraiu símbolos de `{route_path}`. Confira o registro HTTP no diff e no código-fonte."]
    return []


def make_diff_snapshots(
    before: Path,
    after: Path,
    before_graph: Path,
    after_graph: Path,
    *,
    env: dict[str, str],
    base_graph_override: Path | None = None,
) -> tuple[dict, tuple[int, int], tuple[int, int]]:
    if base_graph_override is None:
        run_graphify(
            ["extract", str(before), "--code-only", "--no-cluster", "--out", str(before_graph.parent.parent)],
            env=env,
            display="extraindo a base (somente código; sem backend de linguagem)",
        )
        run_graphify(["cluster-only", "--graph", str(before_graph), "--no-label", "--no-viz"], env=env, display="agrupando a base sem rótulos de IA")
        old_graph_path = before_graph
    else:
        old_graph_path = base_graph_override

    run_graphify(
        ["extract", str(after), "--code-only", "--no-cluster", "--out", str(after_graph.parent.parent)],
        env=env,
        display="extraindo o estado final (somente código; sem backend de linguagem)",
    )
    run_graphify(["cluster-only", "--graph", str(after_graph), "--no-label", "--no-viz"], env=env, display="agrupando o estado final sem rótulos de IA")

    from graphify.analyze import graph_diff
    from graphify.paths import load_node_link_graph

    old_graph = load_node_link_graph(old_graph_path)
    new_graph = load_node_link_graph(after_graph)
    return sorted_graph_delta(graph_diff(old_graph, new_graph)), (old_graph.number_of_nodes(), old_graph.number_of_edges()), (new_graph.number_of_nodes(), new_graph.number_of_edges())


def create_html_report(stage: str, base: str, target_label: str, generated_at: str, base_graph_source: str | None, changes: list[dict[str, str]], delta: dict, old_stats: tuple[int, int], new_stats: tuple[int, int], graph_version: str, python_version: str, limitations: list[str], report_dir: Path) -> None:
    status_labels = {"A": "adicionado", "M": "modificado", "D": "removido"}
    file_rows = "\n".join(
        f"<tr><td>{html.escape(status_labels.get(item['status'], item['status']))}</td><td><code>{html.escape(item['path'])}</code></td></tr>"
        for item in changes
    ) or '<tr><td colspan="2">Nenhum arquivo mudou dentro do escopo.</td></tr>'
    diff_text = (report_dir / "changes.diff").read_text(encoding="utf-8", errors="replace")
    new_nodes = html.escape(str(delta.get("summary", "no changes")))
    limitations_html = "".join(f"<li>{html.escape(item)}</li>" for item in limitations) or "<li>Não foi detectada uma limitação específica além das limitações gerais da extração estática.</li>"
    base_graph_nav = '<a href="base-graph.json">Grafo-base (JSON)</a>' if base_graph_source else ""
    base_graph_meta = f'<p>Grafo-base Graphify: <code>{html.escape(base_graph_source)}</code></p>' if base_graph_source else ""
    html_doc = f'''<!doctype html>
<html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Review Orelha — {html.escape(stage)}</title>
<style>
:root{{color-scheme:light dark;font:16px/1.55 system-ui,sans-serif}}body{{max-width:1100px;margin:2rem auto;padding:0 1rem}}h1,h2{{line-height:1.2}}.cards{{display:flex;flex-wrap:wrap;gap:1rem}}.card{{border:1px solid #8886;border-radius:.7rem;padding:.8rem 1rem;min-width:180px}}nav a{{display:inline-block;margin:.25rem .75rem .25rem 0}}table{{border-collapse:collapse;width:100%}}td,th{{border-bottom:1px solid #8886;text-align:left;padding:.45rem}}pre{{white-space:pre-wrap;overflow-wrap:anywhere;max-height:70vh;overflow:auto;border:1px solid #8886;padding:1rem;border-radius:.5rem}}code{{font-family:ui-monospace,monospace}}small{{opacity:.8}}
</style>
<body><h1>Review da etapa: {html.escape(stage)}</h1>
<p>Base <code>{html.escape(base[:12])}</code> → <code>{html.escape(target_label)}</code></p>
<p>Gerado em <time datetime="{html.escape(generated_at)}">{html.escape(generated_at)}</time></p>
{base_graph_meta}
<nav>{base_graph_nav}<a href="graph.html">Mapa Graphify</a><a href="callflow.html">Fluxo de chamadas</a><a href="README.md">Resumo em Markdown</a><a href="delta.json">Delta do grafo (JSON)</a><a href="sections.json">Áreas do fluxo (JSON)</a><a href="changes.diff">Diff do Git</a><a href="environment.txt">Versões do ambiente</a></nav>
<div class="cards"><div class="card"><b>Arquivos no escopo</b><br>{len(changes)}</div><div class="card"><b>Grafo base</b><br>{old_stats[0]} nós · {old_stats[1]} relações</div><div class="card"><b>Grafo atual</b><br>{new_stats[0]} nós · {new_stats[1]} relações</div><div class="card"><b>Delta estrutural</b><br>{new_nodes}</div></div>
<h2>Arquivos comparados</h2><table><thead><tr><th>Estado</th><th>Arquivo</th></tr></thead><tbody>{file_rows}</tbody></table>
<h2>Diff de código e configuração</h2><p>O Diff do Git detecta mudanças de conteúdo que não alteram as conexões do grafo.</p><details><summary>Mostrar diff completo</summary><pre>{html.escape(diff_text)}</pre></details>
<h2>Limitações verificadas</h2><ul>{limitations_html}<li>O Graphify extrai relações estáticas; confira no código qualquer comportamento dinâmico de middleware ou IoC do Adonis.</li><li>O call-flow usa comunidades do grafo para orientar a navegação e não substitui a leitura do código.</li></ul>
<h2>Ambiente</h2><p>Graphify {html.escape(graph_version)} · Python {html.escape(python_version)} · backend de linguagem desativado.</p>
<p><small>O mapa usa os artefatos reais do Graphify. A extração estática pode não resolver chamadas dinâmicas do Adonis. A visualização do Graphify pode buscar bibliotecas externas na CDN.</small></p>
</body></html>'''
    (report_dir / "review.html").write_text(html_doc, encoding="utf-8")


def create_markdown_report(stage: str, base: str, target_label: str, generated_at: str, base_graph_source: str | None, changes: list[dict[str, str]], delta: dict, old_stats: tuple[int, int], new_stats: tuple[int, int], graph_version: str, python_version: str, limitations: list[str], report_dir: Path) -> None:
    labels = {"A": "adicionado", "M": "modificado", "D": "removido"}
    file_list = "\n".join(f"- **{labels.get(item['status'], item['status'])}:** `{item['path']}`" for item in changes) or "- Nenhum arquivo mudou dentro do escopo."
    base_graph_line = f"**Grafo-base:** `{base_graph_source}`  \n" if base_graph_source else ""
    text = f'''# Review Graphify — {stage}

**Base:** `{base}`  
**Alvo:** `{target_label}`  
**Gerado:** `{generated_at}`  
{base_graph_line}**Graphify:** `{graph_version}` · **Python:** `{python_version}`

## Abrir a revisão

- [Relatório visual integrado](review.html)
- [Mapa do grafo](graph.html)
- [Fluxo de chamadas](callflow.html)
- [Áreas usadas no fluxo](sections.json)
- [Delta estrutural do Graphify](delta.json)
- [Diff completo do Git](changes.diff)
- [Grafo atual em JSON](graph.json)
- [Versões do ambiente e dependências resolvidas](environment.txt)

## Resumo

- Arquivos alterados neste escopo: **{len(changes)}**.
- Grafo base: **{old_stats[0]} nós** e **{old_stats[1]} relações**.
- Grafo atual: **{new_stats[0]} nós** e **{new_stats[1]} relações**.
- Delta Graphify: **{delta.get('summary', 'no changes')}**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

{file_list}

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

{chr(10).join(f'- {item}' for item in limitations) if limitations else '- Nenhuma limitação específica foi detectada além da natureza estática da extração.'}

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
'''
    (report_dir / "README.md").write_text(text, encoding="utf-8")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", help="slug da etapa, por exemplo autores ou harness")
    parser.add_argument("--base", required=True, help="commit inicial da etapa")
    parser.add_argument("--target", help="commit final; omita para comparar a base com a árvore de trabalho atual")
    parser.add_argument("--base-graph", type=Path, help="grafo Graphify capturado no início da etapa")
    parser.add_argument("--scope", action="append", default=[], help="caminho Git incluído no diff; pode repetir")
    return parser.parse_args()


def resolved_environment(graph_version: str, python_version: str) -> str:
    from importlib import metadata

    package_lines = sorted(
        f"{distribution.metadata.get('Name', 'unknown')}=={distribution.version}"
        for distribution in metadata.distributions()
        if distribution.metadata.get("Name")
    )
    uv_env = os.environ.copy()
    bootstrap = REPO_ROOT / ".orelha" / "bootstrap"
    current_pythonpath = uv_env.get("PYTHONPATH", "")
    uv_env["PYTHONPATH"] = os.pathsep.join(part for part in (str(bootstrap), current_pythonpath) if part)
    uv_result = subprocess.run(
        [sys._base_executable, "-m", "uv", "--version"],
        cwd=REPO_ROOT,
        env=uv_env,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    uv_match = re.search(r"\buv\s+([0-9]+(?:\.[0-9A-Za-z.+-]+)+)", uv_result.stdout)
    uv_version = uv_match.group(1) if uv_result.returncode == 0 and uv_match else "não localizado no bootstrap local"
    lines = [f"Python=={python_version}", f"Graphify=={graph_version}", f"uv=={uv_version}", "", "Dependências do ambiente virtual Graphify:", *package_lines]
    return "\n".join(lines) + "\n"


def main() -> int:
    args = parse_args()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,49}", args.stage):
        raise ReviewError("use um nome de etapa simples, em minúsculas, com letras, números e hífen")
    try:
        from importlib.metadata import version

        graph_version = version("graphifyy")
        import graphify  # noqa: F401
    except Exception as exc:
        raise ReviewError("Graphify não está disponível. Execute tools/orelha/setup.ps1 ou tools/orelha/setup.sh primeiro.") from exc
    if graph_version != "0.9.102":
        raise ReviewError(f"versão inesperada do Graphify: {graph_version}; esperada 0.9.102")

    base = resolve_commit(args.base)
    target = resolve_commit(args.target) if args.target else None
    target_label = target[:12] if target else "árvore de trabalho"
    base_graph_path: Path | None = None
    base_graph_source: str | None = None
    if args.base_graph is not None:
        candidate = args.base_graph if args.base_graph.is_absolute() else REPO_ROOT / args.base_graph
        base_graph_path = candidate.resolve()
        try:
            base_graph_source = base_graph_path.relative_to(REPO_ROOT.resolve()).as_posix()
        except ValueError as exc:
            raise ReviewError("o grafo-base deve estar dentro do repositório") from exc
        if not base_graph_path.is_file():
            raise ReviewError(f"grafo-base não encontrado: {base_graph_source}")
    changes = changed_paths(base, target, args.scope)
    report_dir = REPO_ROOT / OUTPUT_ROOT / args.stage
    report_dir.mkdir(parents=True, exist_ok=True)
    diff_path = report_dir / "changes.diff"
    write_git_diff(base, target, changes, diff_path)
    if base_graph_path is not None:
        shutil.copy2(base_graph_path, report_dir / "base-graph.json")

    env = os.environ.copy()
    env.update({
        "GRAPHIFY_BACKEND": "none",
        "GRAPHIFY_NO_AUTO_REFRESH": "1",
        "GRAPHIFY_QUERY_LOG_DISABLE": "1",
        "PYTHONHASHSEED": "0",
    })
    scratch_root = REPO_ROOT / ".orelha" / "scratch"
    scratch_root.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="orelha-graphify-", dir=scratch_root) as temp_name:
        temp_root = Path(temp_name)
        before_root = temp_root / "before" / "project"
        after_root = temp_root / "after" / "project"
        before_output = temp_root / "before" / "livraria-ebooks"
        after_output = temp_root / "after" / "livraria-ebooks"
        copy_commit_snapshot(base, before_root)
        if target:
            copy_commit_snapshot(target, after_root)
        else:
            copy_worktree_snapshot(after_root)
        before_graph = before_output / "graphify-out" / "graph.json"
        after_graph = after_output / "graphify-out" / "graph.json"
        delta, old_stats, new_stats = make_diff_snapshots(
            before_root, after_root, before_graph, after_graph, env=env, base_graph_override=base_graph_path
        )

        run_graphify(["export", "html", "--graph", str(after_graph), "--node-limit", "5000"], env=env, display="gerando o mapa navegável")
        callflow_path = report_dir / "callflow.html"
        sections_path = report_dir / "sections.json"
        sections_data = callflow_sections(after_graph, {item["path"] for item in changes})
        sections_path.write_text(json.dumps(sections_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        run_graphify(["export", "callflow-html", "--graph", str(after_graph), "--sections", str(sections_path), "--lang", "en", "--output", str(callflow_path)], env=env, display="gerando o fluxo de chamadas por áreas do projeto")
        shutil.copy2(after_graph, report_dir / "graph.json")
        generated_graph_html = after_graph.parent / "graph.html"
        if not generated_graph_html.is_file():
            raise ReviewError("o Graphify terminou sem gerar graph.html")
        shutil.copy2(generated_graph_html, report_dir / "graph.html")
        limitations = detected_limitations(after_graph, after_root)

    (report_dir / "delta.json").write_text(json.dumps(delta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    python_version = sys.version.split()[0]
    generated_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    (report_dir / "environment.txt").write_text(resolved_environment(graph_version, python_version), encoding="utf-8")
    create_markdown_report(args.stage, base, target_label, generated_at, base_graph_source, changes, delta, old_stats, new_stats, graph_version, python_version, limitations, report_dir)
    create_html_report(args.stage, base, target_label, generated_at, base_graph_source, changes, delta, old_stats, new_stats, graph_version, python_version, limitations, report_dir)
    print(f"Review pronta: {report_dir.relative_to(REPO_ROOT).as_posix()}/review.html")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ReviewError as exc:
        print(f"Erro no review Orelha: {exc}", file=sys.stderr)
        raise SystemExit(2)
