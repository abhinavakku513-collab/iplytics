"""One name per team and per ground, whatever the scorecard called it that year.

Names not listed here pass through unchanged, so a new team or ground appears by itself.
"""

TEAM_NAMES = {
    "Delhi Daredevils": "Delhi Capitals",
    "Kings XI Punjab": "Punjab Kings",
    "Royal Challengers Bangalore": "Royal Challengers Bengaluru",
    "Rising Pune Supergiant": "Rising Pune Supergiants",
}

# Keys are lower case, without anything after the first comma.
VENUE_NAMES = {
    "m.chinnaswamy stadium": "M Chinnaswamy Stadium",
    "feroz shah kotla": "Arun Jaitley Stadium",
    "sardar patel stadium": "Narendra Modi Stadium",
    "punjab cricket association stadium": "PCA IS Bindra Stadium",
    "punjab cricket association is bindra stadium": "PCA IS Bindra Stadium",
    "subrata roy sahara stadium": "Maharashtra Cricket Association Stadium",
    "bharat ratna shri atal bihari vajpayee ekana cricket stadium": "Ekana Cricket Stadium",
    "andhra cricket association-visakhapatnam district cricket association stadium": "ACA-VDCA Cricket Stadium",
    "dr. y.s. rajasekhara reddy aca-vdca cricket stadium": "ACA-VDCA Cricket Stadium",
    "sheikh zayed stadium": "Zayed Cricket Stadium",
}


def team_name(name):
    return TEAM_NAMES.get(name, name)


def venue_name(name):
    short = name.split(",")[0].strip()
    return VENUE_NAMES.get(short.lower(), short)
