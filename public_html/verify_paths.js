const fs = require('fs');
const path = require('path');

const rootDir = process.cwd();
const issues = [];

function getAllFiles(dirPath, arrayOfFiles) {
    let files;
    try {
        files = fs.readdirSync(dirPath);
    } catch (e) {
        return arrayOfFiles || [];
    }

    arrayOfFiles = arrayOfFiles || [];

    files.forEach(function (file) {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
        } else {
            arrayOfFiles.push(fullPath);
        }
    });

    return arrayOfFiles;
}

const allFiles = getAllFiles(rootDir);
// Map relative path (lower case) -> actual relative path
const fileMap = {};

allFiles.forEach(f => {
    let relative = path.relative(rootDir, f);
    // Normalize to forward slashes
    relative = relative.split(path.sep).join('/');
    fileMap[relative.toLowerCase()] = relative;
});

function checkFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const ext = path.extname(filePath);
    // Relative dir from root
    let relativeDir = path.dirname(path.relative(rootDir, filePath));
    relativeDir = relativeDir.split(path.sep).join('/');
    if (relativeDir === '.') relativeDir = '';

    let regex;
    if (ext === '.html') {
        regex = /(?:src|href)=["']([^"']+)["']/g;
    } else if (ext === '.css') {
        regex = /url\(["']?([^"')]+)["']?\)/g;
    } else {
        return;
    }

    let match;
    while ((match = regex.exec(content)) !== null) {
        let link = match[1];
        if (!link) continue;
        if (link.startsWith('http') || link.startsWith('#') || link.startsWith('javascript:') || link.startsWith('mailto:')) continue;
        if (link.includes('?')) link = link.split('?')[0];

        // Remove ./ at start
        if (link.startsWith('./')) link = link.substring(2);

        let targetPath;
        if (link.startsWith('/')) {
            targetPath = link.substring(1);
        } else {
            if (relativeDir) {
                targetPath = path.join(relativeDir, link).split(path.sep).join('/');
            } else {
                targetPath = link;
            }
        }

        // Handle ../ resolution
        // Node's path.normalize handles .. but keeps separators OS specific.
        // We want to verify against our fileMap which is forward slash keys.

        // A simple way to normalize absolute-like path relative to root:
        // We can just use path.resolve(rootDir, targetPath) and then relative again

        try {
            const absoluteTarget = path.resolve(rootDir, targetPath);
            targetPath = path.relative(rootDir, absoluteTarget).split(path.sep).join('/');
        } catch (e) {
            // Invalid path
        }

        if (targetPath.startsWith('..')) {
            // Link goes outside root, ignore or flag
            continue;
        }

        const lowerTarget = targetPath.toLowerCase();

        if (!fileMap[lowerTarget]) {
            issues.push(`[MISSING] In ${path.relative(rootDir, filePath)}: Link '${link}' resolves to '${targetPath}' -> MISSING`);
        } else {
            const actualPath = fileMap[lowerTarget];
            if (actualPath !== targetPath) {
                // Check if the mismatch is just because of inconsistent traversing or actual case mismatch
                // We compare the suffix.
                // Actually, we demand exact match for portability.
                issues.push(`[CASE] In ${path.relative(rootDir, filePath)}: Link '${link}' resolves to '${targetPath}' but file is '${actualPath}'`);
            }
        }
    }
}

allFiles.forEach(f => {
    if (f.endsWith('.html') || f.endsWith('.css')) {
        checkFile(f);
    }
});

if (issues.length > 0) {
    console.log(issues.join('\n'));
} else {
    console.log("No issues found.");
}
