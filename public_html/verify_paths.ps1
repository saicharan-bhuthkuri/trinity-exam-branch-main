$rootDir = Get-Location
$issues = @()

# Helper to get relative path
function Get-RelativePath($path, $root) {
    return $path.Substring($root.Path.Length + 1).Replace('\', '/')
}

# Regex for HTML and CSS
$regexHtml = '(?:src|href)=["'']([^"''#]+)["'']'
$regexCss = 'url\(["'']?([^"''#)]+)["'']?\)'

$files = Get-ChildItem -Recurse -File | Where-Object { $_.Extension -match '\.(html|css)$' }

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $relativeFileDir = $file.DirectoryName
    
    $regex = if ($file.Extension -eq '.css') { $regexCss } else { $regexHtml }
    
    $matches = [regex]::Matches($content, $regex)
    
    foreach ($match in $matches) {
        $link = $match.Groups[1].Value
        
        # Skip external links, anchors, mailto, javascript
        if ($link -match '^(http|https|mailto:|javascript:)') { continue }
        if ($link -match '^[#]') { continue }
        
        # Remove based on ?
        $cleanLink = $link -split '\?' | Select-Object -First 1
        # Decode URL (simple %20 fix for now, or full decode)
        $cleanLink = [System.Uri]::UnescapeDataString($cleanLink)
        
        # Resolve target path
        $targetPath = ""
        if ($cleanLink.StartsWith('/')) {
            # Root relative
             # Remove leading /
            $cleanLinkNoSlash = $cleanLink.Substring(1)
            $targetPath = Join-Path $rootDir $cleanLinkNoSlash
        } else {
            # Relative
            $targetPath = Join-Path $relativeFileDir $cleanLink
        }
        
        # Normalize path
        $fullPath = $null
        try {
            $fullPath = [System.IO.Path]::GetFullPath($targetPath)
        } catch {
            $issues += "[INVALID PATH] In $($file.Name): Link '$link' is invalid."
            continue
        }

        # Check existence
        if (-not (Test-Path $fullPath)) {
            $issues += "[MISSING] In $($file.Name): Link '$link' not found."
        } else {
            # Check Case Sensitivity
            # Get actual path on disk
            try {
                # Get-Item works, but to get True Case, we can use Get-ChildItem on the parent
                $parentDir = [System.IO.Path]::GetDirectoryName($fullPath)
                $fileName = [System.IO.Path]::GetFileName($fullPath)
                
                $actualFile = Get-ChildItem $parentDir -Filter $fileName | Select-Object -First 1
                
                if ($actualFile) {
                    $actualName = $actualFile.Name
                    if ($actualName -cne $fileName) {
                       $issues += "[CASE MISMATCH] In $($file.Name): Link '$link' expects '$fileName' but found '$actualName'."
                    }
                }
            } catch {
                # Ignore errors during case check if path exists
            }
        }
    }
}

if ($issues.Count -eq 0) {
    Write-Host "No issues found."
} else {
    $issues | ForEach-Object { Write-Host $_ }
}
