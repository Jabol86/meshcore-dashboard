"""Build a clean manual-install zip; no caches, host metadata or private files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
output = root.parent / 'meshcore-dashboard-hacs-1.7.0b1.zip'
component = root / 'custom_components/meshcore_dashboard'
with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
    for file in sorted(component.rglob('*')):
        if file.is_file() and '__pycache__' not in file.parts and file.suffix != '.pyc':
            archive.write(file, file.relative_to(root))
    for name in ['README.md', 'LICENSE', 'hacs.json', 'docs/INSTALL-PL.md', 'docs/API.md', 'docs/validation.json']:
        archive.write(root / name, name)
print(output)
