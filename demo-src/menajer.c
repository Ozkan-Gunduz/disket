/* CM benzeri yuk: surekli hesap + arada ekran guncelleme (CC0) */
#define INITGUID
#include <windows.h>
#include <ddraw.h>
#include <stdio.h>
#include <string.h>
static LRESULT CALLBACK P(HWND w,UINT m,WPARAM a,LPARAM l){return DefWindowProcA(w,m,a,l);}
static void note(const char*s){FILE*f=fopen("sonuc.txt","ab");fprintf(f,"%s\r\n",s);fclose(f);}
typedef struct{int a[16];short v[16];} O; static O o[20000]; static int idx[20000];
static int cmp(const void*x,const void*y){return o[*(int*)x].a[3]-o[*(int*)y].a[3];}
static unsigned r=1; static unsigned rn(void){r=r*1103515245+12345;return r>>8;}
static int unit(void){int i,j,s=0;for(i=0;i<3000;i++){O*p=&o[rn()%20000],*q=&o[rn()%20000];for(j=0;j<16;j++){int d=p->a[j]-q->a[j];if(d>0)s+=d/(j+1);else s-=d&31;p->v[j]+=(short)(s&7);}p->a[3]=(p->a[3]*7+s)&0xffff;}for(i=0;i<1500;i++)idx[i]=rn()%20000;qsort(idx,1500,4,cmp);return s+idx[7];}
int WINAPI WinMain(HINSTANCE h,HINSTANCE q,LPSTR c,int s){WNDCLASSA k={0};MSG m;HWND w;LPDIRECTDRAW d1=0;LPDIRECTDRAW4 d=0;LPDIRECTDRAWSURFACE4 p=0,b=0;DDSURFACEDESC2 e;DDBLTFX fx;DWORD t,n,i,ph,last;char z[120];volatile int sink=0;
 DeleteFileA("sonuc.txt");k.lpfnWndProc=P;k.hInstance=h;k.lpszClassName="D";RegisterClassA(&k);w=CreateWindowExA(0,"D","D",WS_POPUP|WS_VISIBLE,0,0,800,600,0,0,h,0);
 DirectDrawCreate(0,&d1,0);IDirectDraw_QueryInterface(d1,&IID_IDirectDraw4,(void**)&d);IDirectDraw4_SetCooperativeLevel(d,w,DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN);IDirectDraw4_SetDisplayMode(d,800,600,16,0,0);
 memset(&e,0,sizeof e);e.dwSize=sizeof e;e.dwFlags=DDSD_CAPS;e.ddsCaps.dwCaps=DDSCAPS_PRIMARYSURFACE;IDirectDraw4_CreateSurface(d,&e,&p,0);
 memset(&e,0,sizeof e);e.dwSize=sizeof e;e.dwFlags=DDSD_CAPS|DDSD_WIDTH|DDSD_HEIGHT;e.ddsCaps.dwCaps=DDSCAPS_OFFSCREENPLAIN;e.dwWidth=800;e.dwHeight=600;IDirectDraw4_CreateSurface(d,&e,&b,0);
 for(i=0;i<20000;i++)for(n=0;n<16;n++)o[i].a[n]=rn()&0xffff;
 for(ph=0;ph<4;ph++){DWORD every=ph==0?0:ph==1?0:ph==2?100:1,fr=0;t=GetTickCount();last=t;n=0;
  while(GetTickCount()-t<10000){sink+=unit();n++;while(PeekMessageA(&m,0,0,0,PM_REMOVE))DispatchMessageA(&m);
   if(every&&GetTickCount()-last>=every){last=GetTickCount();memset(&fx,0,sizeof fx);fx.dwSize=sizeof fx;for(i=0;i<20;i++){RECT R={20,20+i*28,780,44+i*28};fx.dwFillColor=(n*31+i*1021)&0xffff;IDirectDrawSurface4_Blt(b,&R,0,0,DDBLT_COLORFILL|DDBLT_WAIT,&fx);}{HDC g;if(IDirectDrawSurface4_GetDC(b,&g)==DD_OK){for(i=0;i<20;i++)TextOutA(g,30,24+i*28,"Galatasaray 2 - 1 Fenerbahce",28);IDirectDrawSurface4_ReleaseDC(b,g);}}IDirectDrawSurface4_Blt(p,0,b,0,DDBLT_WAIT,0);fr++;}}
  sprintf(z,"%s: %lu birim, %lu kare",ph==0?"isinma":ph==1?"yalniz hesap":ph==2?"hesap+10kare/sn":"hesap+her adimda ekran",n,fr);note(z);}
 note("BITTI");while(GetMessageA(&m,0,0,0)>0)DispatchMessageA(&m);return 0;}
