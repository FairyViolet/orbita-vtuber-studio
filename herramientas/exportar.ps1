$ErrorActionPreference = 'Stop'
Push-Location "$PSScriptRoot/../personajes/luma"
try {
    # Empaquetar las dos expresiones registradas sobre un lienzo comun.
    foreach ($ojos in 0,1) {
        foreach ($voz in 0,1) {
            $nombre = @('reposo','habla','parpadeo','habla-parpadeo')[2*$ojos+$voz]
            $filtro = "[0:v]format=rgba[b];[1:v]split=2[o][m];[o]crop=490:128:385:458,format=rgba,colorchannelmixer=aa=$ojos[e];[m]crop=138:100:560:635,format=rgba,colorchannelmixer=aa=$voz[v];[b][e]overlay=385:458:format=rgb[t];[t][v]overlay=560:635:format=rgb,format=rgba"
            & ffmpeg -v error -y -i arte/base.png -i arte/expresion.png -filter_complex $filtro -frames:v 1 -update 1 "png/$nombre.png"
            if ($LASTEXITCODE) { throw "Error al exportar $nombre" }
        }
    }
} finally { Pop-Location }
