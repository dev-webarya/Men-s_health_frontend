$filePath = ".\src\pages\Audio.jsx"
$pattern = "export default function AudioPage"

# Read all lines
$lines = @(Get-Content -Path $filePath)

# Find matching line
$matchInfo = Select-String -Path $filePath -Pattern $pattern

if ($matchInfo) {
    $lineNum = $matchInfo.LineNumber
    Write-Host "Found pattern at line: $lineNum"
    Write-Host ""
    Write-Host "Line $lineNum and next 5 lines:"
    Write-Host ""
    
    for ($i = 0; $i -lt 6; $i++) {
        $index = $lineNum - 1 + $i
        if ($index -lt $lines.Count) {
            $currentNum = $lineNum + $i
            $line = $lines[$index]
            Write-Host "$currentNum : $line"
        }
    }
} else {
    Write-Host "Pattern not found"
}
