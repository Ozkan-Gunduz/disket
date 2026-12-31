/* Disket Kontrol Testi - public domain (CC0). Fare, klavye, ses ve kare hizini dener. */
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <mmsystem.h>
#include <stdio.h>
#define W 640
#define H 480
static int mx=320,my=240,lb,rb,score,miss,bricks[5][10],left_,right_,frames,fps,sound=1; static float bx=320,by=300,vx=3,vy=-3,px=320;
static wchar_t lastkey[64]=L"-",typed[24]; static DWORD t0; static HDC mem; static HBITMAP bmp;
static BYTE wav[44+2205];
static void mkwav(void){ DWORD n=2205,r=22050; int i; memcpy(wav,"RIFF",4); *(DWORD*)(wav+4)=36+n; memcpy(wav+8,"WAVEfmt ",8); *(DWORD*)(wav+16)=16; *(WORD*)(wav+20)=1; *(WORD*)(wav+22)=1; *(DWORD*)(wav+24)=r; *(DWORD*)(wav+28)=r; *(WORD*)(wav+32)=1; *(WORD*)(wav+34)=8; memcpy(wav+36,"data",4); *(DWORD*)(wav+40)=n; for(i=0;i<(int)n;i++) wav[44+i]=(i/25)%2?150:106; }
static void beep(void){ if(sound) PlaySoundA((char*)wav,0,SND_MEMORY|SND_ASYNC|SND_NODEFAULT); }
static void reset(void){int i,j;for(i=0;i<5;i++)for(j=0;j<10;j++)bricks[i][j]=1;}
static void step(void){ int i,j,c=0; if(left_)px-=6; if(right_)px+=6; if(px<50)px=50; if(px>590)px=590; bx+=vx;by+=vy;
 if(bx<8||bx>W-8){vx=-vx;bx+=vx;} if(by<78){vy=-vy;by+=vy;} if(by>430&&by<442&&vy>0&&bx>px-52&&bx<px+52){vy=-vy;vx=(bx-px)/12;beep();}
 if(by>H){miss++;bx=px;by=400;vy=-3;} i=(int)(by-90)/18; j=(int)bx/64; if(by>=90&&i<5&&j>=0&&j<10&&bricks[i][j]){bricks[i][j]=0;vy=-vy;score+=10;beep();}
 for(i=0;i<5;i++)for(j=0;j<10;j++)c+=bricks[i][j]; if(!c)reset(); }
static void fill(int x,int y,int w,int h,COLORREF c){RECT r={x,y,x+w,y+h};HBRUSH b=CreateSolidBrush(c);FillRect(mem,&r,b);DeleteObject(b);}
static void draw(HWND w){ int i,j; wchar_t s[200]; static const COLORREF col[5]={RGB(232,72,52),RGB(244,150,40),RGB(250,208,60),RGB(70,170,90),RGB(60,120,210)}; HDC dc;
 fill(0,0,W,H,RGB(18,34,48)); fill(0,0,W,70,RGB(226,226,218)); SetBkMode(mem,TRANSPARENT); SetTextColor(mem,RGB(20,20,20));
 wsprintfW(s,L"Fare: %d,%d   Sol: %s   Sa\x011f: %s",mx,my,lb?L"BASILI":L"-",rb?L"BASILI":L"-"); TextOutW(mem,12,8,s,lstrlenW(s));
 wsprintfW(s,L"Tu\x015f: %s   Yaz\x0131: %s",lastkey,typed); TextOutW(mem,12,28,s,lstrlenW(s));
 wsprintfW(s,L"Kare/sn: %d   Puan: %d   Ka\x00e7" L"an: %d",fps,score,miss); TextOutW(mem,12,48,s,lstrlenW(s));
 fill(500,12,128,46,sound?RGB(70,170,90):RGB(160,160,160)); SetTextColor(mem,RGB(255,255,255)); lstrcpyW(s,sound?L"Ses a\x00e7\x0131k":L"Ses kapal\x0131"); TextOutW(mem,530,27,s,lstrlenW(s));
 for(i=0;i<5;i++)for(j=0;j<10;j++)if(bricks[i][j])fill(j*64+2,90+i*18,60,15,col[i]);
 fill((int)px-50,434,100,10,RGB(240,240,235)); fill((int)bx-6,(int)by-6,12,12,rb?RGB(232,72,52):RGB(255,255,255));
 dc=GetDC(w);BitBlt(dc,0,0,W,H,mem,0,0,SRCCOPY);ReleaseDC(w,dc);}
static LRESULT CALLBACK proc(HWND w,UINT m,WPARAM a,LPARAM l){ int n; switch(m){
 case WM_CREATE:{HDC dc=GetDC(w);mem=CreateCompatibleDC(dc);bmp=CreateCompatibleBitmap(dc,W,H);SelectObject(mem,bmp);SelectObject(mem,GetStockObject(DEFAULT_GUI_FONT));ReleaseDC(w,dc);reset();mkwav();t0=GetTickCount();SetTimer(w,1,15,0);return 0;}
 case WM_TIMER: step();draw(w);frames++; if(GetTickCount()-t0>=1000){fps=frames*1000/(GetTickCount()-t0);frames=0;t0=GetTickCount();} return 0;
 case WM_MOUSEMOVE: mx=(short)LOWORD(l);my=(short)HIWORD(l);px=mx;return 0;
 case WM_LBUTTONDOWN: lb=1;mx=(short)LOWORD(l);my=(short)HIWORD(l);if(mx>=500&&mx<628&&my>=12&&my<58)sound=!sound;beep();return 0; case WM_LBUTTONUP: lb=0;return 0;
 case WM_RBUTTONDOWN: rb=1;return 0; case WM_RBUTTONUP: rb=0;return 0;
 case WM_KEYDOWN: if(!GetKeyNameTextW((LONG)l,lastkey,60))wsprintfW(lastkey,L"0x%X",(int)a); if(a==VK_LEFT)left_=1;if(a==VK_RIGHT)right_=1;return 0;
 case WM_KEYUP: if(a==VK_LEFT)left_=0;if(a==VK_RIGHT)right_=0;return 0;
 case WM_CHAR: n=lstrlenW(typed); if(a==8){if(n)typed[n-1]=0;} else if(a>=32){ if(n>=22){n=0;} typed[n]=(wchar_t)a;typed[n+1]=0;} return 0;
 case WM_DESTROY: PostQuitMessage(0);return 0;} return DefWindowProcW(w,m,a,l);}
int WINAPI WinMain(HINSTANCE h,HINSTANCE p,LPSTR c,int s){ WNDCLASSW k={0};MSG m;HWND w; k.lpfnWndProc=proc;k.hInstance=h;k.lpszClassName=L"DT";k.hCursor=LoadCursor(0,IDC_ARROW); RegisterClassW(&k);
 w=CreateWindowW(L"DT",L"Disket Kontrol Testi",WS_POPUP|WS_VISIBLE,0,0,W,H,0,0,h,0); SetFocus(w); while(GetMessage(&m,0,0,0)>0){TranslateMessage(&m);DispatchMessage(&m);} return 0;}
