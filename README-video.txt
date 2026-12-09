ORA148 site – adding the .mov video (only one video is planned)
1) ffmpeg -i INPUT.mov -an -vf "scale='min(1920,iw)':-2,fps=30" -c:v libx264 -preset slow -crf 26 -profile:v high -pix_fmt yuv420p -movflags +faststart videos/ora148.mp4
   ffmpeg -ss 1 -i videos/ora148.mp4 -frames:v 1 -vf scale=1600:-2 assets/img/video-poster.webp
2) In assets/main.js set SITE_VIDEOS.hero = 'videos/ora148.mp4' (and/or slide1).
3) Republish: bash /workspace/publish-herenow.sh /workspace/sites/ora148 --slug cedar-thicket-z2p6  (run from /workspace/sites)
