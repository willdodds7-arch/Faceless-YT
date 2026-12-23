"""Command line: python -m channel {check,advance,skip,hash,produce,account,publish,hold} <episode folder>"""
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from .checks import ORDER, check_episode, content_hash


def _record(folder, status, note):
    path = Path(folder) / "state.json"
    state = json.loads(path.read_text(encoding="utf-8"))
    entry = {"status": status, "at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    if note:
        entry["note"] = note
    state["status"] = status
    state["history"].append(entry)
    path.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _fail(folder, errors):
    print(f"FAIL {folder}", file=sys.stderr)
    for error in errors:
        print(f"  - {error}", file=sys.stderr)
    return 1


def main(argv=None):
    parser = argparse.ArgumentParser(prog="python -m channel")
    commands = parser.add_subparsers(dest="command", required=True)
    check = commands.add_parser("check", help="validate one or more episodes")
    check.add_argument("folders", nargs="*", type=Path)
    advance = commands.add_parser("advance", help="start a new episode, or move one to its next status, if it qualifies")
    advance.add_argument("folder", type=Path)
    skip = commands.add_parser("skip", help="abandon an episode")
    skip.add_argument("folder", type=Path)
    skip.add_argument("--reason", required=True)
    digest = commands.add_parser("hash", help="print the content_hash a review must record")
    digest.add_argument("folder", type=Path)
    digest.add_argument("stage", choices=["script", "video"])
    build = commands.add_parser("produce", help="narrate, draw and measure an episode's videos")
    build.add_argument("folder", type=Path)
    build.add_argument("--build", type=Path, help="output folder (default build/<episode>)")
    build.add_argument("--stills", action="store_true", help="stop after drawing one still per scene")
    commands.add_parser("account", help="show which YouTube channel the stored access belongs to")
    send = commands.add_parser("publish", help="upload a reviewed episode and schedule it")
    send.add_argument("folder", type=Path)
    send.add_argument("--build", type=Path, required=True, help="folder with the finished files")
    send.add_argument("--at", type=datetime.fromisoformat, required=True, help="when the long video goes public")
    send.add_argument("--only", help="add just this Short, such as s4, to an episode already published")
    send.add_argument("--replace", action="store_true", help="hold back an older uploaded version once this one is ready")
    stop = commands.add_parser("hold", help="take the publish times off an episode's private videos, without deleting them")
    stop.add_argument("folder", type=Path)
    args = parser.parse_args(argv)

    if args.command == "check":
        folders = args.folders or sorted(p for p in Path("episodes").iterdir() if p.is_dir())
        failed = 0
        for folder in folders:
            errors = check_episode(folder)
            if errors:
                failed += _fail(folder, errors)
            else:
                print(f"ok   {folder}")
        return 1 if failed else 0

    if args.command == "hash":
        print(content_hash(args.folder, args.stage))
        return 0

    if args.command in ("account", "publish", "hold"):
        from .publish import hold, publish, uploads_of
        from .youtube import YouTube, YouTubeError

        try:
            youtube = YouTube()
            if args.command == "account":
                title, problems = youtube.account()
                print(f"signed in to: {title}")
                if problems:
                    return _fail("account", problems)
                print("uploads, long videos, custom thumbnails and stats are all allowed")
            elif args.command == "hold":
                hold(youtube, uploads_of(args.folder, youtube))
            else:
                print(json.dumps(publish(args.folder, args.build, args.at, youtube, only=args.only, replace=args.replace), indent=2))
        except YouTubeError as exc:
            return _fail(getattr(args, "folder", "account"), [str(exc)])
        return 0

    state = args.folder / "state.json"
    if args.command == "advance" and args.folder.is_dir() and not state.exists():
        # A new episode. Its files must pass every check for a draft, or it does not start.
        state.write_text(json.dumps({"episode": args.folder.name, "status": "drafted", "history": []}), encoding="utf-8")
        _record(args.folder, "drafted", None)
        errors = check_episode(args.folder)
        if errors:
            state.unlink()
            return _fail(args.folder, errors)
        print(f"{args.folder}: new > drafted")
        return 0

    errors = check_episode(args.folder)
    if args.command == "produce":
        if errors:
            return _fail(args.folder, errors)
        from .produce import produce  # Imported here so that checking needs no media tools.

        try:
            produce(args.folder, args.build or Path("build") / args.folder.name, args.stills)
        except RuntimeError as exc:
            return _fail(args.folder, [str(exc)])
        return 0

    current = None
    if (args.folder / "state.json").is_file():
        try:
            current = json.loads((args.folder / "state.json").read_text(encoding="utf-8")).get("status")
        except (json.JSONDecodeError, AttributeError):
            pass

    if args.command == "skip":
        if current not in ORDER[:4]:
            return _fail(args.folder, [f"cannot skip an episode whose status is {current}"])
        _record(args.folder, "skipped", args.reason)
        print(f"{args.folder}: {current} > skipped")
        return 0

    if errors:
        return _fail(args.folder, errors)
    if current not in ORDER[:-1]:
        return _fail(args.folder, [f"cannot advance an episode whose status is {current}"])
    target = ORDER[ORDER.index(current) + 1]
    errors = check_episode(args.folder, target)
    if errors:
        return _fail(args.folder, [f"not ready for {target}"] + errors)
    _record(args.folder, target, None)
    print(f"{args.folder}: {current} > {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
