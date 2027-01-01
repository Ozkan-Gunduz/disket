/* Boşta dönen menajer oyunu taklidi (CC0): her tıklamada bir iş yapar, arada sürekli PeekMessage ile döner.
   1. tık: 8 sn'lik sessiz hesap, sonunda ekran değişir. 2. tık: 12 adım, her adım ~2 sn hesap ve ekran değişimi. */
#define INITGUID
#include <windows.h>
#include <ddraw.h>
#include <stdio.h>
#include <string.h>
static int tik;static LRESULT CALLBACK P(HWND w,UINT m,WPARAM a,LPARAM l){if(m==WM_LBUTTONDOWN)tik++;return DefWindowProcA(w,m,a,l);}
static LPDIRECTDRAWSURFACE4 p;static void ekran(DWORD c){DDBLTFX fx;memset(&fx,0,sizeof fx);fx.dwSize=sizeof fx;fx.dwFillColor=c;IDirectDrawSurface4_Blt(p,0,0,0,DDBLT_COLORFILL|DDBLT_WAIT,&fx);}
static unsigned d[4096];static volatile unsigned s;static void is(int n){unsigned x=1;int i,j;for(j=0;j<n;j++)for(i=0;i<4096;i++){x=x*1103515245+12345+d[(x>>9)&4095];if(x&64)d[i]^=x;else s+=x/7;}}
static void yaz(const char*t){FILE*f=fopen("sonuc.txt","ab");fputs(t,f);fclose(f);}
int WINAPI WinMain(HINSTANCE h,HINSTANCE q,LPSTR c,int sh){WNDCLASSA k={0};MSG m;HWND w;LPDIRECTDRAW d1=0;LPDIRECTDRAW4 dd=0;DDSURFACEDESC2 e;DWORD t;int i,once=0,n;char z[80];
 DeleteFileA("sonuc.txt");k.lpfnWndProc=P;k.hInstance=h;k.lpszClassName="D";RegisterClassA(&k);w=CreateWindowExA(0,"D","D",WS_POPUP|WS_VISIBLE,0,0,800,600,0,0,h,0);
 DirectDrawCreate(0,&d1,0);IDirectDraw_QueryInterface(d1,&IID_IDirectDraw4,(void**)&dd);IDirectDraw4_SetCooperativeLevel(dd,w,DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN);IDirectDraw4_SetDisplayMode(dd,800,600,16,0,0);
 memset(&e,0,sizeof e);e.dwSize=sizeof e;e.dwFlags=DDSD_CAPS;e.ddsCaps.dwCaps=DDSCAPS_PRIMARYSURFACE;IDirectDraw4_CreateSurface(dd,&e,&p,0);ekran(0x1234);
 is(600);t=GetTickCount();is(600);t=GetTickCount()-t;n=t?600*100/(int)t:600;if(n<1)n=1; /* n: 100 ms'lik is */
 yaz("HAZIR ");while(1){while(PeekMessageA(&m,0,0,0,PM_REMOVE))DispatchMessageA(&m);
  if(tik!=once){once=tik;t=GetTickCount();if(tik==1){is(n*80);ekran(0x0780);}else for(i=0;i<12;i++){is(n*20);ekran(i*1357+5);}sprintf(z,"tik%d=%lu ",tik,GetTickCount()-t);yaz(z);}}}
